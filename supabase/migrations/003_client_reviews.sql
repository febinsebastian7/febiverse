-- ============================================================================
-- FEBIVERSE — Client Reviews & Testimonials Schema (Additive & Idempotent)
-- ============================================================================
-- Run this in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Safe to run on existing databases: preserves all existing tables and data.
-- Only approved reviews are publicly readable. All writes go through the
-- Next.js server using SUPABASE_SERVICE_ROLE_KEY.
-- ============================================================================

create table if not exists public.reviews (
  id text primary key,
  client_name text not null,
  business_name text not null default '',
  website_url text not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  review_text text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  approved_at timestamptz
);

create index if not exists idx_reviews_status_approved_at
  on public.reviews (status, approved_at desc);

create index if not exists idx_reviews_created_at
  on public.reviews (created_at desc);

drop trigger if exists trg_reviews_updated_at on public.reviews;
create trigger trg_reviews_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

alter table public.reviews enable row level security;

drop policy if exists "Public can read approved reviews" on public.reviews;
create policy "Public can read approved reviews"
  on public.reviews
  for select
  to anon, authenticated
  using (status = 'approved');

-- Reload PostgREST schema cache immediately
notify pgrst, 'reload schema';
