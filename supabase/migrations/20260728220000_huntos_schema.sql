-- HuntOS production schema (Supabase Postgres)
-- Run in Supabase SQL Editor or via migration.

create extension if not exists "pgcrypto";

create table if not exists public.candidate (
  id int primary key check (id = 1),
  full_name text not null,
  email text,
  location text not null default 'Chile',
  languages jsonb not null default '["Español","Inglés técnico"]'::jsonb,
  years_experience int not null default 5,
  summary text,
  skills jsonb not null default '[]'::jsonb,
  leadership boolean not null default true,
  preferred_remote text not null default 'remote',
  min_salary_usd int default 60000,
  target_technologies jsonb not null default '[]'::jsonb,
  target_companies jsonb not null default '[]'::jsonb,
  cv_base text,
  keywords jsonb not null default '[]'::jsonb,
  strategy_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.companies (
  id bigint generated always as identity primary key,
  name text not null unique,
  slug text not null unique,
  website text,
  careers_url text,
  industry text,
  size text,
  funding text,
  ceo text,
  culture text,
  tech_stack jsonb default '[]'::jsonb,
  benefits text,
  glassdoor_rating numeric,
  news_summary text,
  product text,
  stability_score int default 50,
  research_json jsonb default '{}'::jsonb,
  researched_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id bigint generated always as identity primary key,
  external_id text not null,
  source text not null,
  title text not null,
  company_name text not null,
  company_id bigint references public.companies(id),
  url text not null,
  description text,
  location text,
  remote_type text,
  salary_min int,
  salary_max int,
  salary_currency text default 'USD',
  salary_raw text,
  technologies jsonb default '[]'::jsonb,
  seniority text,
  published_at timestamptz,
  fingerprint text not null unique,
  score int,
  score_breakdown jsonb default '{}'::jsonb,
  decision text,
  status text not null default 'new',
  salary_changed boolean default false,
  previous_salary_raw text,
  is_duplicate boolean default false,
  duplicate_of bigint references public.jobs(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, external_id)
);

create index if not exists idx_jobs_score on public.jobs (score desc);
create index if not exists idx_jobs_status on public.jobs (status);
create index if not exists idx_jobs_decision on public.jobs (decision);
create index if not exists idx_jobs_published on public.jobs (published_at);

create table if not exists public.applications (
  id bigint generated always as identity primary key,
  job_id bigint not null unique references public.jobs(id),
  company_name text not null,
  applied_at timestamptz,
  status text not null default 'draft',
  stage text default 'preparation',
  contact_name text,
  contact_email text,
  recruiter_linkedin text,
  probability numeric default 0.5,
  observations text default '',
  last_interaction timestamptz,
  cv_variant text,
  cover_letter text,
  rejection_reason text,
  offer_salary int,
  offer_details text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_apps_status on public.applications (status);

create table if not exists public.search_runs (
  id bigint generated always as identity primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  sources_queried jsonb default '[]'::jsonb,
  jobs_found int default 0,
  jobs_new int default 0,
  jobs_updated int default 0,
  auto_applied int default 0,
  pending int default 0,
  discarded int default 0,
  errors jsonb default '[]'::jsonb,
  status text default 'running'
);

create table if not exists public.alerts (
  id bigint generated always as identity primary key,
  type text not null,
  title text not null,
  message text not null,
  job_id bigint references public.jobs(id),
  company_id bigint references public.companies(id),
  read boolean default false,
  created_at timestamptz not null default now()
);

create table if not exists public.learning_insights (
  id bigint generated always as identity primary key,
  application_id bigint references public.applications(id),
  cause text not null,
  action_taken text not null,
  keyword_changes jsonb default '[]'::jsonb,
  ranking_changes jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.agent_log (
  id bigint generated always as identity primary key,
  level text not null default 'info',
  action text not null,
  details jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value)
values ('hunting_enabled', 'false'::jsonb)
on conflict (key) do nothing;

alter table public.candidate enable row level security;
alter table public.companies enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.search_runs enable row level security;
alter table public.alerts enable row level security;
alter table public.learning_insights enable row level security;
alter table public.agent_log enable row level security;
alter table public.app_settings enable row level security;

-- Service role bypasses RLS. No anon policies: data is server-only via service key.
