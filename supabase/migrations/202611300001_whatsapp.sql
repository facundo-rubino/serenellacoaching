-- Spec 006: WhatsApp Cloud API automations (1, 2, 6, 7, 10) and inbox (8, 9).
-- Enqueueing happens in triggers so every entry path (admin, public forms, import) behaves the same.

-- Same rule as whatsappUrl() in src/lib/admin/clients.ts: digits only, Uruguay (598) by default.
create or replace function public.wa_phone(p text)
returns text
language sql
immutable
as $$
  select case
    when d = '' then null
    when d like '00%' then substr(d, 3)
    when d like '0%' then '598' || substr(d, 2)
    when length(d) = 8 then '598' || d
    else d
  end
  from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as d) s;
$$;

alter table public.clients
  add column whatsapp_opt_out boolean not null default false,
  add column phone_wa text generated always as (public.wa_phone(phone)) stored;
create index clients_phone_wa_idx on public.clients (phone_wa);

alter table public.inquiries
  add column phone_wa text generated always as (public.wa_phone(phone)) stored,
  drop constraint inquiries_kind_check,
  add constraint inquiries_kind_check check (kind in ('contacto', 'curso', 'whatsapp'));
create index inquiries_phone_wa_idx on public.inquiries (phone_wa);

-- Single-row settings. Everything starts off until Meta templates are approved.
create table public.whatsapp_settings (
  id boolean primary key default true check (id),
  ficha_enabled boolean not null default false,
  encuesta_enabled boolean not null default false,
  acuse_enabled boolean not null default false,
  alerta_enabled boolean not null default false,
  alert_phone text,
  updated_at timestamptz not null default now()
);
insert into public.whatsapp_settings default values;

create trigger whatsapp_settings_set_updated_at
before update on public.whatsapp_settings
for each row execute function public.set_updated_at();

create table public.whatsapp_outbox (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('ficha', 'encuesta', 'acuse', 'curso', 'alerta')),
  ref_id uuid not null,
  send_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'skipped', 'failed')),
  attempts smallint not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, ref_id)
);
create index whatsapp_outbox_due_idx on public.whatsapp_outbox (send_at) where status = 'pending';

create trigger whatsapp_outbox_set_updated_at
before update on public.whatsapp_outbox
for each row execute function public.set_updated_at();

create table public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  direction text not null check (direction in ('in', 'out')),
  phone_wa text not null, -- joins to clients/inquiries by phone, so history survives "Pasar a clientes"
  outbox_id uuid references public.whatsapp_outbox(id) on delete set null,
  wa_message_id text unique,
  template text,
  body text,
  status text not null default 'sent' check (status in ('received', 'sent', 'delivered', 'read', 'failed')),
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index whatsapp_messages_phone_idx on public.whatsapp_messages (phone_wa, created_at desc);

create trigger whatsapp_messages_set_updated_at
before update on public.whatsapp_messages
for each row execute function public.set_updated_at();

alter table public.whatsapp_settings enable row level security;
alter table public.whatsapp_outbox enable row level security;
alter table public.whatsapp_messages enable row level security;

create policy "Admins read whatsapp settings" on public.whatsapp_settings
for select to authenticated using (public.is_admin());
create policy "Admins update whatsapp settings" on public.whatsapp_settings
for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins read whatsapp outbox" on public.whatsapp_outbox
for select to authenticated using (public.is_admin());
create policy "Admins read whatsapp messages" on public.whatsapp_messages
for select to authenticated using (public.is_admin());

revoke all on public.whatsapp_settings, public.whatsapp_outbox, public.whatsapp_messages from anon;

-- Enqueue triggers (security definer: they also fire from the anon form RPCs).
create or replace function public.enqueue_whatsapp_client()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.phone_wa is not null and new.intake_completed_at is null and not new.whatsapp_opt_out
     and (select ficha_enabled from whatsapp_settings) then
    insert into whatsapp_outbox (kind, ref_id) values ('ficha', new.id) on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger clients_enqueue_whatsapp
after insert on public.clients
for each row execute function public.enqueue_whatsapp_client();

create or replace function public.enqueue_whatsapp_session()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    -- Only recent sessions: back-filled history must not trigger surveys.
    if new.session_date >= current_date - 1 and (select encuesta_enabled from whatsapp_settings) then
      insert into whatsapp_outbox (kind, ref_id, send_at)
      values ('encuesta', new.id, ((new.session_date + 1)::timestamp + time '10:00') at time zone 'America/Montevideo')
      on conflict do nothing;
    end if;
  elsif new.survey_answered_at is not null and old.survey_answered_at is null
        and new.survey_score <= 3 and (select alerta_enabled from whatsapp_settings) then
    insert into whatsapp_outbox (kind, ref_id) values ('alerta', new.id) on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger client_sessions_enqueue_whatsapp
after insert or update of survey_answered_at on public.client_sessions
for each row execute function public.enqueue_whatsapp_session();

create or replace function public.enqueue_whatsapp_inquiry()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.phone_wa is not null and new.kind in ('contacto', 'curso')
     and (select acuse_enabled from whatsapp_settings) then
    insert into whatsapp_outbox (kind, ref_id)
    values (case when new.kind = 'curso' then 'curso' else 'acuse' end, new.id)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger inquiries_enqueue_whatsapp
after insert on public.inquiries
for each row execute function public.enqueue_whatsapp_inquiry();

-- Atomic claim for the cron worker (service_role only).
create or replace function public.claim_whatsapp_outbox(batch_size integer default 20)
returns setof public.whatsapp_outbox
language sql
security definer
set search_path = public
as $$
  update whatsapp_outbox o
  set status = 'sending', attempts = o.attempts + 1
  where o.id in (
    select id from whatsapp_outbox
    where (status = 'pending' and send_at <= now())
       -- a worker that died mid-send: retry (at most 3 attempts in total, see the app)
       or (status = 'sending' and updated_at < now() - interval '10 minutes')
    order by send_at
    limit batch_size
    for update skip locked
  )
  returning o.*;
$$;

revoke all on function public.claim_whatsapp_outbox(integer) from public, anon, authenticated;
grant execute on function public.claim_whatsapp_outbox(integer) to service_role;
revoke all on function public.enqueue_whatsapp_client() from public, anon, authenticated;
revoke all on function public.enqueue_whatsapp_session() from public, anon, authenticated;
revoke all on function public.enqueue_whatsapp_inquiry() from public, anon, authenticated;

-- Cron: every minute, POST to the app. The secret lives in Vault (not in git):
--   select vault.create_secret('<same value as CRON_SECRET>', 'whatsapp_cron_secret');
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'whatsapp-outbox',
  '* * * * *',
  $cron$
  select net.http_post(
    url := 'https://serenellacoaching.com/api/whatsapp/cron',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'whatsapp_cron_secret'),
      'Content-Type', 'application/json'
    ),
    timeout_milliseconds := 60000
  )
  where exists (select 1 from public.whatsapp_outbox where status = 'pending' and send_at <= now())
    and exists (select 1 from vault.decrypted_secrets where name = 'whatsapp_cron_secret');
  $cron$
);
