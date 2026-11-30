-- Spec 007: ficha/listado de clientes con base para marketing + compras (Hotmart y directas).

-- Persona
alter table public.clients
  alter column country drop default,
  add column region text check (length(region) <= 120),
  add column acquisition_campaign text check (length(acquisition_campaign) <= 120),
  add column marketing_consent_at timestamptz,
  add column marketing_opt_out_at timestamptz,
  add column tags text[] not null default '{}';

alter table public.clients drop constraint if exists clients_referral_source_check;
alter table public.clients add constraint clients_referral_source_check check (referral_source in
  ('recomendacion','instagram','facebook','google','sitio_web','hotmart','anuncio','otro'));

-- Falla si ya hay emails repetidos: resolverlos antes de aplicar.
create unique index clients_email_uidx on public.clients (lower(email)) where email is not null;
create index clients_country_idx on public.clients (country);
create index clients_tags_idx on public.clients using gin (tags);

-- Compras
create table public.client_purchases (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  source text not null default 'directo' check (source in ('hotmart','directo')),
  external_id text check (length(external_id) <= 80),
  product_label text not null check (length(trim(product_label)) between 1 and 200),
  purchased_at timestamptz not null,
  amount_usd numeric(10,2) check (amount_usd >= 0),
  paid_currency text check (paid_currency ~ '^[A-Z]{3}$'),
  paid_amount numeric(12,2) check (paid_amount >= 0),
  payment_method text check (length(payment_method) <= 60),
  installments smallint check (installments between 1 and 48),
  coupon text check (length(coupon) <= 60),
  campaign text check (length(campaign) <= 120),
  session_id uuid references public.client_sessions(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (source, external_id)
);

create index client_purchases_client_idx on public.client_purchases (client_id, purchased_at desc);
create index client_purchases_pending_idx on public.client_purchases (client_id) where session_id is null;

alter table public.client_purchases enable row level security;
create policy "Admins read purchases" on public.client_purchases
for select to authenticated using (public.is_admin());
create policy "Admins insert purchases" on public.client_purchases
for insert to authenticated with check (public.is_admin());
create policy "Admins update purchases" on public.client_purchases
for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete purchases" on public.client_purchases
for delete to authenticated using (public.is_admin());
revoke all on public.client_purchases from anon;

-- Resumen: columnas nuevas al final (create or replace lo permite).
create or replace view public.client_summary with (security_invoker = true) as
select c.id as client_id,
       coalesce(least(c.first_visit_date, s.first_session), c.first_visit_date, s.first_session) as first_visit,
       s.last_session as last_visit,
       coalesce(s.sessions_count, 0) as sessions_count,
       current_date - s.last_session as days_since_last,
       coalesce(p.purchases_count, 0) as purchases_count,
       coalesce(p.total_usd, 0) as total_usd,
       p.last_purchase,
       coalesce(p.pending_sessions, 0) as pending_sessions
from public.clients c
left join (
  select client_id, min(session_date) as first_session, max(session_date) as last_session, count(*) as sessions_count
  from public.client_sessions group by client_id
) s on s.client_id = c.id
left join (
  select client_id, count(*) as purchases_count, sum(amount_usd) as total_usd,
         max(purchased_at) as last_purchase, count(*) filter (where session_id is null) as pending_sessions
  from public.client_purchases group by client_id
) p on p.client_id = c.id;

revoke all on public.client_summary from anon;
