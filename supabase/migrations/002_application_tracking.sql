-- ============================================================================
-- FEBIVERSE — Application Tracking Token Migration (Additive & Idempotent)
-- ============================================================================
-- Run this in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Safe to run on existing databases: preserves all existing application records.
-- Only stores a SHA-256 hash of each cryptographically random tracking token.
-- ============================================================================

alter table public.applications
  add column if not exists tracking_token_hash text;

create unique index if not exists idx_applications_tracking_token_hash
  on public.applications (tracking_token_hash)
  where tracking_token_hash is not null;

-- Reload PostgREST schema cache immediately
notify pgrst, 'reload schema';
