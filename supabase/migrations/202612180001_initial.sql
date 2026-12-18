-- Run once in the TokenTrim project's SQL Editor. All changes commit together.
begin;

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  engine_version text not null,
  catalog_version text not null,
  -- Store only validated, public-safe structured fields. No free text or contact data.
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object')
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  report_id uuid not null references public.reports(id),
  email text not null check (length(email) between 3 and 254),
  company varchar(150),
  role varchar(100),
  spend_band varchar(50),
  intent text not null check (intent in ('report','callback','price_alert')),
  consent_at timestamptz,
  check (intent = 'report' or consent_at is not null)
);
create index leads_report_idx on public.leads(report_id);

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  lead_id uuid not null references public.leads(id),
  idempotency_key text not null unique,
  status text not null default 'pending' check (status in ('pending','sent','failed')),
  attempts integer not null default 0 check (attempts >= 0),
  provider_message_id text,
  last_error_code varchar(80)
);
create index deliveries_status_idx on public.deliveries(status,created_at);

create table public.quota_buckets (
  action text not null,
  subject_hash text not null,
  window_start timestamptz not null,
  expires_at timestamptz not null check (expires_at > window_start),
  used bigint not null default 0 check (used >= 0),
  primary key(action,subject_hash,window_start)
);
create index quota_expiry_idx on public.quota_buckets(expires_at);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.deliveries enable row level security;
alter table public.quota_buckets enable row level security;

revoke all on public.reports, public.leads, public.deliveries, public.quota_buckets
  from public, anon, authenticated, service_role;
grant select, insert on public.reports, public.leads to service_role;
grant select, insert, update on public.deliveries to service_role;
grant select, insert, update, delete on public.quota_buckets to service_role;

notify pgrst, 'reload schema';
commit;
