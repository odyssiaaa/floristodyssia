-- Florist Odyssia — Supabase Schema for Short Gift Links (?g=XXXXXX / /g/XXXXXX)
-- Run this SQL in Supabase Dashboard -> SQL Editor.

CREATE TABLE IF NOT EXISTS public.bouquets (
  id text PRIMARY KEY CHECK (char_length(id) BETWEEN 5 AND 16 AND id ~ '^[A-Za-z0-9_-]+$'),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object' AND pg_column_size(payload) <= 65536),
  expires_at timestamptz DEFAULT (now() + interval '7 days'),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Partial index for fast expiry lookups and scheduled cleanup
CREATE INDEX IF NOT EXISTS idx_bouquets_expires_at
  ON public.bouquets (expires_at)
  WHERE expires_at IS NOT NULL;

-- Enable Row-Level Security (required for exposed public schema)
ALTER TABLE public.bouquets ENABLE ROW LEVEL SECURITY;

-- Explicit grants for Data API / PostgREST roles (immutable snapshots: SELECT + INSERT only)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.bouquets TO anon, authenticated;

-- Public read access so recipients can open shared short links
DROP POLICY IF EXISTS "bouquets_public_read" ON public.bouquets;
CREATE POLICY "bouquets_public_read"
  ON public.bouquets
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Public insert with structural validation (no UPDATE/DELETE allowed for public clients)
DROP POLICY IF EXISTS "bouquets_public_insert" ON public.bouquets;
CREATE POLICY "bouquets_public_insert"
  ON public.bouquets
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(id) BETWEEN 5 AND 16
    AND id ~ '^[A-Za-z0-9_-]+$'
    AND jsonb_typeof(payload) = 'object'
    AND pg_column_size(payload) <= 65536
  );
