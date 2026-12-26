-- Florist Odyssia — Supabase Schema for Short Gift Links (?g=XXXXXX / /g/XXXXXX)
-- Run this SQL in Supabase Dashboard -> SQL Editor.

CREATE TABLE IF NOT EXISTS public.bouquets (
  id text PRIMARY KEY CHECK (char_length(id) BETWEEN 5 AND 16 AND id ~ '^[A-Za-z0-9_-]+$'),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object' AND pg_column_size(payload) < 100000),
  expires_at timestamptz DEFAULT (now() + interval '7 days'),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Tighten existing table check constraint if table was previously created with a different size rule
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.bouquets'::regclass
      AND conname = 'bouquets_payload_check'
  ) THEN
    ALTER TABLE public.bouquets DROP CONSTRAINT bouquets_payload_check;
    ALTER TABLE public.bouquets
      ADD CONSTRAINT bouquets_payload_check
      CHECK (jsonb_typeof(payload) = 'object' AND pg_column_size(payload) < 100000);
  END IF;
END $$;

-- Partial index for fast expiry lookups and scheduled cleanup
CREATE INDEX IF NOT EXISTS idx_bouquets_expires_at
  ON public.bouquets (expires_at)
  WHERE expires_at IS NOT NULL;

-- Enable Row-Level Security (required for exposed public schema)
ALTER TABLE public.bouquets ENABLE ROW LEVEL SECURITY;

-- Explicit least-privilege grants (immutable snapshots: SELECT + INSERT only; UPDATE/DELETE blocked)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.bouquets TO anon, authenticated;
REVOKE UPDATE, DELETE ON TABLE public.bouquets FROM anon, authenticated;

-- Public read access so recipients can open shared short links by id
DROP POLICY IF EXISTS "bouquets_public_read" ON public.bouquets;
CREATE POLICY "bouquets_public_read"
  ON public.bouquets
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Public insert with structural & size validation (< 100KB prevents payload spam)
DROP POLICY IF EXISTS "bouquets_public_insert" ON public.bouquets;
CREATE POLICY "bouquets_public_insert"
  ON public.bouquets
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(id) BETWEEN 5 AND 16
    AND id ~ '^[A-Za-z0-9_-]+$'
    AND jsonb_typeof(payload) = 'object'
    AND pg_column_size(payload) < 100000
  );
