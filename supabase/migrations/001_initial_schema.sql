-- ============================================================================
-- FEBIVERSE — Initial Supabase PostgreSQL Schema & Security Setup
-- ============================================================================
-- Run this script in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Safe to run on a fresh project. All tables have Row Level Security enabled.
-- Private submission tables (applications, enquiries, activity_log) allow
-- NO anonymous/public access; the Next.js server uses SUPABASE_SERVICE_ROLE_KEY.
-- ============================================================================

-- Helper trigger to keep updated_at current
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Opportunities (Publicly readable only when published = true)
-- ----------------------------------------------------------------------------
create table if not exists public.opportunities (
  id text primary key,
  number text not null default '01',
  title text not null,
  description text not null default '',
  responsibilities text not null default '',
  skills text not null default '',
  focus text not null default '',
  openings integer not null default 1 check (openings >= 0),
  deadline text not null default '',
  published boolean not null default true,
  accepting_applications boolean not null default true,
  filled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_opportunities_published
  on public.opportunities (published, filled, accepting_applications);

drop trigger if exists trg_opportunities_updated_at on public.opportunities;
create trigger trg_opportunities_updated_at
  before update on public.opportunities
  for each row execute function public.set_updated_at();

alter table public.opportunities enable row level security;

drop policy if exists "Public can read published opportunities" on public.opportunities;
create policy "Public can read published opportunities"
  on public.opportunities
  for select
  to anon, authenticated
  using (published = true);

-- ----------------------------------------------------------------------------
-- 2. Career Applications (Private — service_role only)
-- ----------------------------------------------------------------------------
create table if not exists public.applications (
  id text primary key,
  full_name text not null,
  email text not null,
  phone text not null,
  location text not null,
  current_status text not null,
  institution text not null default '',
  position text not null,
  position_title text not null,
  area_of_interest text not null,
  skills text not null,
  portfolio_url text not null default '',
  linkedin_url text not null default '',
  github_url text not null default '',
  motivation text not null,
  resume_storage_path text,
  resume_original_name text,
  resume_mime_type text not null default 'application/pdf',
  resume_size integer,
  status text not null default 'new'
    check (status in ('new', 'reviewing', 'shortlisted', 'interview', 'accepted', 'rejected')),
  archived boolean not null default false,
  notes text not null default '',
  status_history jsonb not null default '[]'::jsonb,
  last_reviewed_at timestamptz,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_applications_submitted_at
  on public.applications (submitted_at desc);

create index if not exists idx_applications_status
  on public.applications (status, archived);

create index if not exists idx_applications_position
  on public.applications (position);

drop trigger if exists trg_applications_updated_at on public.applications;
create trigger trg_applications_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

alter table public.applications enable row level security;
-- Intentionally NO anon/authenticated policies: private PII + resumes.

-- ----------------------------------------------------------------------------
-- 3. Project Enquiries (Private — service_role only)
-- ----------------------------------------------------------------------------
create table if not exists public.enquiries (
  id text primary key,
  name text not null,
  email text not null,
  phone text not null default '',
  company text not null default '',
  service text not null default '',
  budget text not null default '',
  message text not null,
  status text not null default 'new'
    check (status in ('new', 'reviewing', 'contacted', 'completed')),
  notes text not null default '',
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_enquiries_submitted_at
  on public.enquiries (submitted_at desc);

create index if not exists idx_enquiries_status
  on public.enquiries (status);

drop trigger if exists trg_enquiries_updated_at on public.enquiries;
create trigger trg_enquiries_updated_at
  before update on public.enquiries
  for each row execute function public.set_updated_at();

alter table public.enquiries enable row level security;
-- Intentionally NO anon/authenticated policies: private lead submissions.

-- ----------------------------------------------------------------------------
-- 4. Site Settings & CMS Configuration (Public read for 'default' row only)
-- ----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id text primary key,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

alter table public.site_settings enable row level security;

drop policy if exists "Public can read default site settings" on public.site_settings;
create policy "Public can read default site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (id = 'default');

-- ----------------------------------------------------------------------------
-- 5. Admin Activity Log (Private — service_role only)
-- ----------------------------------------------------------------------------
create table if not exists public.activity_log (
  id text primary key,
  type text not null,
  title text not null,
  detail text not null default '',
  actor text not null default 'Admin',
  entity_id text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_log_created_at
  on public.activity_log (created_at desc);

alter table public.activity_log enable row level security;
-- Intentionally NO anon/authenticated policies: internal audit log.

-- ----------------------------------------------------------------------------
-- 6. Private Storage Bucket for PDF Resumes
-- ----------------------------------------------------------------------------
-- Creates a PRIVATE bucket named 'resumes' (max 5 MB, PDF only).
-- If this statement fails on restricted SQL roles, create it manually in:
-- Supabase Dashboard -> Storage -> New Bucket -> Name: "resumes" -> Public: OFF
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 5242880, array['application/pdf'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['application/pdf'];

-- ----------------------------------------------------------------------------
-- 7. Reload PostgREST schema cache immediately
-- ----------------------------------------------------------------------------
notify pgrst, 'reload schema';
