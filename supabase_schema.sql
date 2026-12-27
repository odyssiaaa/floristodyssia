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

-- =========================================================================
-- Couple Botanical Streak ("Taman Berdua") — ?garden=XXXXXX / /garden/XXXXXX
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.couple_gardens (
  id text PRIMARY KEY CHECK (char_length(id) BETWEEN 5 AND 16 AND id ~ '^[A-Za-z0-9_-]+$'),
  partner_a text NOT NULL CHECK (char_length(partner_a) BETWEEN 1 AND 40),
  partner_b text NOT NULL CHECK (char_length(partner_b) BETWEEN 1 AND 40),
  flower_type text NOT NULL DEFAULT 'peony_higanbana' CHECK (char_length(flower_type) BETWEEN 1 AND 40),
  flower_words text NOT NULL DEFAULT 'FOREVER' CHECK (char_length(flower_words) BETWEEN 1 AND 40),
  world_theme text NOT NULL DEFAULT 'sky' CHECK (world_theme IN ('sky', 'land', 'underwater')),
  tint text NOT NULL DEFAULT 'default' CHECK (char_length(tint) BETWEEN 1 AND 32),
  streak_count integer NOT NULL DEFAULT 1 CHECK (streak_count >= 1 AND streak_count <= 9999),
  last_watered_a date,
  last_watered_b date,
  daily_note text DEFAULT '' CHECK (char_length(coalesce(daily_note, '')) <= 180),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_couple_gardens_created_at
  ON public.couple_gardens (created_at DESC);

ALTER TABLE public.couple_gardens ENABLE ROW LEVEL SECURITY;

-- Least-privilege grants: UPDATE restricted strictly to daily watering columns; DELETE revoked
GRANT SELECT, INSERT ON TABLE public.couple_gardens TO anon, authenticated;
GRANT UPDATE (streak_count, last_watered_a, last_watered_b, daily_note) ON TABLE public.couple_gardens TO anon, authenticated;
REVOKE DELETE ON TABLE public.couple_gardens FROM anon, authenticated;

DROP POLICY IF EXISTS "couple_gardens_public_read" ON public.couple_gardens;
CREATE POLICY "couple_gardens_public_read"
  ON public.couple_gardens
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "couple_gardens_public_insert" ON public.couple_gardens;
CREATE POLICY "couple_gardens_public_insert"
  ON public.couple_gardens
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(id) BETWEEN 5 AND 16
    AND id ~ '^[A-Za-z0-9_-]+$'
    AND char_length(partner_a) BETWEEN 1 AND 40
    AND char_length(partner_b) BETWEEN 1 AND 40
    AND world_theme IN ('sky', 'land', 'underwater')
    AND streak_count >= 1
    AND streak_count <= 9999
    AND char_length(coalesce(daily_note, '')) <= 180
  );

DROP POLICY IF EXISTS "couple_gardens_public_update" ON public.couple_gardens;
CREATE POLICY "couple_gardens_public_update"
  ON public.couple_gardens
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (
    streak_count >= 1
    AND streak_count <= 9999
    AND char_length(coalesce(daily_note, '')) <= 180
  );
