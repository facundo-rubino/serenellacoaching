-- Spec 005: public forms (inquiries, intake, satisfaction survey).
-- Public writes go only through security definer functions; anon never touches tables.

alter table public.clients
  alter column country set default 'UY',
  add column intake_token uuid not null unique default gen_random_uuid(),
  add column intake_completed_at timestamptz;

alter table public.client_sessions
  add column survey_token uuid not null unique default gen_random_uuid(),
  add column survey_score smallint check (survey_score between 1 and 5),
  add column survey_comment text,
  add column survey_answered_at timestamptz;

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'contacto' check (kind in ('contacto', 'curso')),
  course_id uuid references public.content_items(id) on delete set null,
  course_label text,
  full_name text not null check (length(trim(full_name)) between 1 and 120),
  phone text check (length(phone) <= 40),
  email text check (length(email) <= 200),
  message text check (length(message) <= 4000),
  client_id uuid references public.clients(id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);

create index inquiries_pending_idx on public.inquiries (handled_at nulls first, created_at desc);

alter table public.inquiries enable row level security;

create policy "Admins read inquiries" on public.inquiries
for select to authenticated using (public.is_admin());

create policy "Admins update inquiries" on public.inquiries
for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admins delete inquiries" on public.inquiries
for delete to authenticated using (public.is_admin());

revoke all on public.inquiries from anon;

-- ponytail: no rate limit beyond the honeypot in the Next action; add one if spam shows up.
create or replace function public.submit_inquiry(
  p_kind text,
  p_course_id uuid,
  p_full_name text,
  p_phone text,
  p_email text,
  p_message text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_label text;
  v_id uuid;
begin
  if p_kind not in ('contacto', 'curso') then
    raise exception 'invalid kind';
  end if;
  if nullif(trim(p_phone), '') is null and nullif(trim(p_email), '') is null then
    raise exception 'phone or email required';
  end if;

  if p_course_id is not null then
    select title into v_label from public.content_items
    where id = p_course_id and type = 'course' and status = 'published';
    if v_label is null then
      raise exception 'invalid course';
    end if;
  end if;

  insert into public.inquiries (kind, course_id, course_label, full_name, phone, email, message)
  values (
    p_kind,
    p_course_id,
    v_label,
    trim(p_full_name),
    nullif(trim(p_phone), ''),
    nullif(lower(trim(p_email)), ''),
    nullif(trim(p_message), '')
  )
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.get_intake(p_token uuid)
returns table (first_name text, completed boolean)
language sql
stable
security definer
set search_path = public
as $$
  select split_part(full_name, ' ', 1), intake_completed_at is not null
  from public.clients
  where intake_token = p_token and archived_at is null;
$$;

create or replace function public.submit_intake(
  p_token uuid,
  p_full_name text,
  p_phone text,
  p_email text,
  p_city text,
  p_area text,
  p_birth_date date,
  p_referral_source text,
  p_notes text,
  p_consent boolean
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_consent is not true then
    raise exception 'consent required';
  end if;

  update public.clients set
    full_name = coalesce(nullif(trim(p_full_name), ''), full_name),
    phone = coalesce(nullif(trim(p_phone), ''), phone),
    email = coalesce(nullif(lower(trim(p_email)), ''), email),
    city = coalesce(nullif(trim(p_city), ''), city),
    area = coalesce(nullif(trim(p_area), ''), area),
    birth_date = coalesce(p_birth_date, birth_date),
    referral_source = coalesce(nullif(p_referral_source, ''), referral_source),
    notes = case
      when nullif(trim(p_notes), '') is null then notes
      else concat_ws(E'\n\n', notes, 'Ficha: ' || left(trim(p_notes), 4000))
    end,
    consent_at = coalesce(consent_at, now()),
    intake_completed_at = now()
  where intake_token = p_token and intake_completed_at is null and archived_at is null;

  return found;
end;
$$;

create or replace function public.get_survey(p_token uuid)
returns table (first_name text, therapy text, session_date date, answered boolean)
language sql
stable
security definer
set search_path = public
as $$
  select split_part(c.full_name, ' ', 1), s.therapy_label, s.session_date, s.survey_answered_at is not null
  from public.client_sessions s
  join public.clients c on c.id = s.client_id
  where s.survey_token = p_token;
$$;

create or replace function public.submit_survey(p_token uuid, p_score smallint, p_comment text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.client_sessions set
    survey_score = p_score,
    survey_comment = nullif(left(trim(p_comment), 2000), ''),
    survey_answered_at = now()
  where survey_token = p_token and survey_answered_at is null;

  return found;
end;
$$;

revoke all on function public.submit_inquiry(text, uuid, text, text, text, text) from public;
revoke all on function public.get_intake(uuid) from public;
revoke all on function public.submit_intake(uuid, text, text, text, text, text, date, text, text, boolean) from public;
revoke all on function public.get_survey(uuid) from public;
revoke all on function public.submit_survey(uuid, smallint, text) from public;

grant execute on function public.submit_inquiry(text, uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.get_intake(uuid) to anon, authenticated;
grant execute on function public.submit_intake(uuid, text, text, text, text, text, date, text, text, boolean) to anon, authenticated;
grant execute on function public.get_survey(uuid) to anon, authenticated;
grant execute on function public.submit_survey(uuid, smallint, text) to anon, authenticated;
