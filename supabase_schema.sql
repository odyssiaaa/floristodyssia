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

-- Least-privilege grants: UPDATE restricted strictly to daily watering + meta columns; DELETE revoked
GRANT SELECT, INSERT ON TABLE public.couple_gardens TO anon, authenticated;
GRANT UPDATE (streak_count, last_watered_a, last_watered_b, daily_note) ON TABLE public.couple_gardens TO anon, authenticated;
REVOKE DELETE ON TABLE public.couple_gardens FROM anon, authenticated;

-- Upgrade couple_gardens with owner_a_id, owner_b_id & bounded JSONB meta (capsules, pulse, music, photo, notes, shield)
ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS owner_a_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS owner_b_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS meta jsonb NOT NULL DEFAULT '{}'::jsonb
  CHECK (jsonb_typeof(meta) = 'object' AND pg_column_size(meta) < 60000);

CREATE INDEX IF NOT EXISTS idx_couple_gardens_owner_a_id
  ON public.couple_gardens (owner_a_id)
  WHERE owner_a_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_couple_gardens_owner_b_id
  ON public.couple_gardens (owner_b_id)
  WHERE owner_b_id IS NOT NULL;

GRANT UPDATE (streak_count, last_watered_a, last_watered_b, daily_note, meta) ON TABLE public.couple_gardens TO anon, authenticated;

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
    AND jsonb_typeof(coalesce(meta, '{}'::jsonb)) = 'object'
    AND pg_column_size(coalesce(meta, '{}'::jsonb)) < 60000
  );

-- =========================================================================
-- Optional Google OAuth User Linking & Cloud Synced Conservatory
-- =========================================================================
ALTER TABLE public.bouquets
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_bouquets_user_id
  ON public.bouquets (user_id)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS partner_b_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_couple_gardens_user_id
  ON public.couple_gardens (user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_couple_gardens_partner_b_user_id
  ON public.couple_gardens (partner_b_user_id)
  WHERE partner_b_user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.user_conservatory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type text NOT NULL DEFAULT 'bouquet' CHECK (item_type IN ('bouquet', 'sent', 'garden', 'preset')),
  item_key text NOT NULL CHECK (char_length(item_key) BETWEEN 1 AND 240),
  title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 120),
  sender text DEFAULT '' CHECK (char_length(coalesce(sender, '')) <= 80),
  saved_date text DEFAULT '' CHECK (char_length(coalesce(saved_date, '')) <= 32),
  url text NOT NULL CHECK (char_length(url) BETWEEN 1 AND 512),
  meta jsonb DEFAULT '{}'::jsonb CHECK (jsonb_typeof(meta) = 'object' AND pg_column_size(meta) < 8192),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_type, item_key)
);

-- Upgrade existing user_conservatory check constraint safely if table already exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.user_conservatory'::regclass
      AND conname = 'user_conservatory_item_type_check'
  ) THEN
    ALTER TABLE public.user_conservatory DROP CONSTRAINT user_conservatory_item_type_check;
    ALTER TABLE public.user_conservatory
      ADD CONSTRAINT user_conservatory_item_type_check
      CHECK (item_type IN ('bouquet', 'sent', 'garden', 'preset'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_user_conservatory_user_updated
  ON public.user_conservatory (user_id, updated_at DESC);

ALTER TABLE public.user_conservatory ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.user_conservatory FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_conservatory TO authenticated;

DROP POLICY IF EXISTS "user_conservatory_select_own" ON public.user_conservatory;
CREATE POLICY "user_conservatory_select_own"
  ON public.user_conservatory
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_conservatory_insert_own" ON public.user_conservatory;
CREATE POLICY "user_conservatory_insert_own"
  ON public.user_conservatory
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_conservatory_update_own" ON public.user_conservatory;
CREATE POLICY "user_conservatory_update_own"
  ON public.user_conservatory
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_conservatory_delete_own" ON public.user_conservatory;
CREATE POLICY "user_conservatory_delete_own"
  ON public.user_conservatory
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);
