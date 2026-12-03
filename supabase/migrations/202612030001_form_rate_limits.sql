-- Spec 008: rate limits for the public forms.
--
-- 1. Per visitor: the server action hashes the visitor's IP with a server secret
--    (HMAC-SHA256, the IP itself is never sent or stored) and asks
--    consume_form_quota() before saving. 5 submissions per form per 10 minutes.
-- 2. Global: submit_inquiry is callable with the public anon key, so a trigger
--    also caps new inquiries site-wide, whoever calls it.

create table if not exists public.form_rate_limits (
  id bigint generated always as identity primary key,
  form text not null check (form in ('inquiry', 'intake', 'survey')),
  client_hash text not null check (client_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

create index if not exists form_rate_limits_lookup_idx
  on public.form_rate_limits (form, client_hash, created_at desc);
create index if not exists form_rate_limits_created_idx
  on public.form_rate_limits (created_at);

-- Only reachable through consume_form_quota(): RLS on, no policies, no grants.
alter table public.form_rate_limits enable row level security;
revoke all on public.form_rate_limits from anon, authenticated;

create or replace function public.consume_form_quota(p_form text, p_client_hash text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  c_max constant integer := 5;
  c_window constant interval := interval '10 minutes';
  v_count integer;
begin
  if p_form not in ('inquiry', 'intake', 'survey') or p_client_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid input';
  end if;

  -- Housekeeping: nothing older than a day is needed.
  delete from public.form_rate_limits where created_at < now() - interval '1 day';

  -- Serialize concurrent submissions of the same visitor so the count is exact.
  perform pg_advisory_xact_lock(hashtext(p_form || ':' || p_client_hash));

  select count(*) into v_count
  from public.form_rate_limits
  where form = p_form
    and client_hash = p_client_hash
    and created_at > now() - c_window;

  if v_count >= c_max then
    return false;
  end if;

  insert into public.form_rate_limits (form, client_hash) values (p_form, p_client_hash);
  return true;
end;
$$;

revoke all on function public.consume_form_quota(text, text) from public;
grant execute on function public.consume_form_quota(text, text) to anon, authenticated;

-- Global cap on inquiries (a real consulta is a few per day).
create or replace function public.limit_inquiry_rate()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (
    select count(*) from public.inquiries where created_at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'too many inquiries' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.limit_inquiry_rate() from public;

drop trigger if exists limit_inquiry_rate on public.inquiries;
create trigger limit_inquiry_rate before insert on public.inquiries
for each row execute function public.limit_inquiry_rate();

create index if not exists inquiries_created_idx on public.inquiries (created_at desc);
