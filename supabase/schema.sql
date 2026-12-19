-- Run this once in the Supabase SQL editor (Project -> SQL Editor -> New query).
-- Two tables. Row Level Security is ON and there are NO policies, so the public (anon) key can read
-- nothing. Only the server, which holds the service key, can read and write.
create table if not exists public.reports (
  id text primary key,
  -- 10 random characters, used in the public URL
  created_at timestamptz not null default now(),
  inputs jsonb not null,
  -- the workload lines (models and volumes)
  result jsonb not null,
  -- the full cost analysis, computed on the server
  current_monthly numeric not null,
  optimized_monthly numeric not null,
  monthly_savings numeric not null,
  annual_savings numeric not null
);
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  report_id text not null references public.reports (id) on delete cascade,
  email text not null,
  company text,
  role text,
  spend_band text,
  wants_call boolean not null default false,
  price_alerts boolean not null default false,
  ip_hash text not null,
  -- short one-way hash, never the raw address
  emailed boolean not null default false
);
create index if not exists leads_report_id_idx on public.leads (report_id);
create index if not exists leads_created_at_idx on public.leads (created_at);
alter table public.reports enable row level security;
alter table public.leads enable row level security;
-- No "create policy" lines on purpose.
-- Let the server (service_role) use the tables even when "Grant API access to new tables automatically"
-- was left off when the project was created. The public roles (anon, authenticated) get nothing.
grant usage on schema public to service_role;
grant select,
  insert on public.reports to service_role;
grant select,
  insert on public.leads to service_role;