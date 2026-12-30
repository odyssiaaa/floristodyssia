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

-- Explicit first-class columns for Royal Couple Sanctuary (backward-compatible with meta)
ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS anniversary_date date;

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS capsule_7_msg text DEFAULT ''
  CHECK (char_length(coalesce(capsule_7_msg, '')) <= 240);

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS capsule_30_msg text DEFAULT ''
  CHECK (char_length(coalesce(capsule_30_msg, '')) <= 240);

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS music_type text NOT NULL DEFAULT 'default'
  CHECK (music_type IN ('default', 'track', 'youtube', 'url'));

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS music_source text DEFAULT ''
  CHECK (char_length(coalesce(music_source, '')) <= 512);

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS shared_photo text DEFAULT ''
  CHECK (char_length(coalesce(shared_photo, '')) <= 40000);

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS memory_logs jsonb NOT NULL DEFAULT '[]'::jsonb
  CHECK (jsonb_typeof(memory_logs) = 'array' AND pg_column_size(memory_logs) < 16000);

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS last_pulse_by text DEFAULT ''
  CHECK (char_length(coalesce(last_pulse_by, '')) <= 40);

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS last_pulse_at timestamptz;

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS shield_count integer NOT NULL DEFAULT 1
  CHECK (shield_count >= 0 AND shield_count <= 3);

ALTER TABLE public.couple_gardens
  ADD COLUMN IF NOT EXISTS extra_data jsonb NOT NULL DEFAULT '{}'::jsonb
  CHECK (jsonb_typeof(extra_data) = 'object' AND pg_column_size(extra_data) < 16000);

CREATE INDEX IF NOT EXISTS idx_couple_gardens_owner_a_id
  ON public.couple_gardens (owner_a_id)
  WHERE owner_a_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_couple_gardens_owner_b_id
  ON public.couple_gardens (owner_b_id)
  WHERE owner_b_id IS NOT NULL;

GRANT UPDATE (
  streak_count,
  last_watered_a,
  last_watered_b,
  daily_note,
  meta,
  anniversary_date,
  capsule_7_msg,
  capsule_30_msg,
  music_type,
  music_source,
  shared_photo,
  memory_logs,
  last_pulse_by,
  last_pulse_at,
  shield_count,
  extra_data
) ON TABLE public.couple_gardens TO anon, authenticated;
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
    AND shield_count >= 0
    AND shield_count <= 3
    AND music_type IN ('default', 'track', 'youtube', 'url')
    AND char_length(coalesce(shared_photo, '')) <= 40000
    AND jsonb_typeof(coalesce(memory_logs, '[]'::jsonb)) = 'array'
    AND jsonb_typeof(coalesce(extra_data, '{}'::jsonb)) = 'object'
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
  item_type text NOT NULL DEFAULT 'bouquet' CHECK (item_type IN ('bouquet', 'sent', 'garden', 'preset', 'group', 'oracle')),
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
      CHECK (item_type IN ('bouquet', 'sent', 'garden', 'preset', 'group', 'oracle'));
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

-- =========================================================================
-- Buket Kolaborasi Rame-Rame ("Circle / Group Bouquet") — ?group=XXXXXX
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.group_bouquets (
  id text PRIMARY KEY CHECK (char_length(id) BETWEEN 5 AND 16 AND id ~ '^[A-Za-z0-9_-]+$'),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  recipient text NOT NULL CHECK (char_length(recipient) BETWEEN 1 AND 48),
  occasion text NOT NULL DEFAULT 'wisuda' CHECK (occasion IN ('wisuda', 'ulang_tahun', 'perpisahan', 'lainnya')),
  creator_name text NOT NULL CHECK (char_length(creator_name) BETWEEN 1 AND 40),
  creator_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  wrap_paper text NOT NULL DEFAULT 'velvet_maroon' CHECK (char_length(wrap_paper) BETWEEN 1 AND 32),
  world_theme text NOT NULL DEFAULT 'sky' CHECK (world_theme IN ('sky', 'land', 'underwater')),
  contributions jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(contributions) = 'array' AND pg_column_size(contributions) < 48000),
  is_delivered boolean NOT NULL DEFAULT false,
  delivered_bouquet_id text DEFAULT '' CHECK (char_length(coalesce(delivered_bouquet_id, '')) <= 16),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_group_bouquets_created_at
  ON public.group_bouquets (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_group_bouquets_creator_user_id
  ON public.group_bouquets (creator_user_id)
  WHERE creator_user_id IS NOT NULL;

ALTER TABLE public.group_bouquets ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON TABLE public.group_bouquets TO anon, authenticated;
GRANT UPDATE (contributions, is_delivered, delivered_bouquet_id) ON TABLE public.group_bouquets TO anon, authenticated;
REVOKE DELETE ON TABLE public.group_bouquets FROM anon, authenticated;

-- Unified alias columns for group_bouquets (backward-compatible with contributions/is_delivered)
ALTER TABLE public.group_bouquets
  ADD COLUMN IF NOT EXISTS code text UNIQUE CHECK (code IS NULL OR (char_length(code) BETWEEN 5 AND 16 AND code ~ '^[A-Za-z0-9_-]+$'));
ALTER TABLE public.group_bouquets
  ADD COLUMN IF NOT EXISTS recipient_name text DEFAULT '' CHECK (char_length(coalesce(recipient_name, '')) <= 48);
ALTER TABLE public.group_bouquets
  ADD COLUMN IF NOT EXISTS theme text DEFAULT 'blood_moon' CHECK (char_length(coalesce(theme, '')) <= 40);
ALTER TABLE public.group_bouquets
  ADD COLUMN IF NOT EXISTS stems jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(stems) = 'array' AND pg_column_size(stems) < 48000);
ALTER TABLE public.group_bouquets
  ADD COLUMN IF NOT EXISTS finalized boolean NOT NULL DEFAULT false;

GRANT UPDATE (contributions, is_delivered, delivered_bouquet_id, stems, finalized) ON TABLE public.group_bouquets TO anon, authenticated;

DROP POLICY IF EXISTS "group_bouquets_public_read" ON public.group_bouquets;
CREATE POLICY "group_bouquets_public_read"
  ON public.group_bouquets
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "group_bouquets_public_insert" ON public.group_bouquets;
CREATE POLICY "group_bouquets_public_insert"
  ON public.group_bouquets
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(id) BETWEEN 5 AND 16
    AND id ~ '^[A-Za-z0-9_-]+$'
    AND char_length(title) BETWEEN 1 AND 80
    AND char_length(recipient) BETWEEN 1 AND 48
    AND char_length(creator_name) BETWEEN 1 AND 40
    AND occasion IN ('wisuda', 'ulang_tahun', 'perpisahan', 'lainnya')
    AND world_theme IN ('sky', 'land', 'underwater')
    AND jsonb_typeof(coalesce(contributions, '[]'::jsonb)) = 'array'
    AND pg_column_size(coalesce(contributions, '[]'::jsonb)) < 48000
  );

DROP POLICY IF EXISTS "group_bouquets_public_update" ON public.group_bouquets;
CREATE POLICY "group_bouquets_public_update"
  ON public.group_bouquets
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (
    jsonb_typeof(coalesce(contributions, '[]'::jsonb)) = 'array'
    AND pg_column_size(coalesce(contributions, '[]'::jsonb)) < 48000
    AND char_length(coalesce(delivered_bouquet_id, '')) <= 16
  );

-- =========================================================================
-- Langit Harapan Publik ("Sky of Wishes" — Lentera Anonim Interaktif)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.wish_lanterns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL CHECK (char_length(message) BETWEEN 3 AND 160),
  flower_type text NOT NULL DEFAULT 'peony_higanbana' CHECK (char_length(flower_type) BETWEEN 1 AND 40),
  color_tone text NOT NULL DEFAULT 'gold' CHECK (color_tone IN ('gold', 'crimson', 'rose', 'azure', 'emerald')),
  alias text NOT NULL DEFAULT 'Anonim' CHECK (char_length(alias) BETWEEN 1 AND 32),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wish_lanterns_created_at
  ON public.wish_lanterns (created_at DESC);

ALTER TABLE public.wish_lanterns ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON TABLE public.wish_lanterns TO anon, authenticated;
REVOKE UPDATE, DELETE ON TABLE public.wish_lanterns FROM anon, authenticated;

DROP POLICY IF EXISTS "wish_lanterns_public_read" ON public.wish_lanterns;
CREATE POLICY "wish_lanterns_public_read"
  ON public.wish_lanterns
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "wish_lanterns_public_insert" ON public.wish_lanterns;
CREATE POLICY "wish_lanterns_public_insert"
  ON public.wish_lanterns
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(message) BETWEEN 3 AND 160
    AND char_length(flower_type) BETWEEN 1 AND 40
    AND color_tone IN ('gold', 'crimson', 'rose', 'azure', 'emerald')
    AND char_length(alias) BETWEEN 1 AND 32
  );

-- =========================================================================
-- Unified Public Sky of Wishes Table ("public_wishes")
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.public_wishes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  initials text NOT NULL DEFAULT 'Anonim' CHECK (char_length(initials) BETWEEN 1 AND 32),
  flower_id text NOT NULL DEFAULT 'peony_higanbana' CHECK (char_length(flower_id) BETWEEN 1 AND 40),
  wish_text text NOT NULL CHECK (char_length(wish_text) BETWEEN 3 AND 160),
  color_hex text NOT NULL DEFAULT '#F6C978' CHECK (char_length(color_hex) BETWEEN 4 AND 16),
  intent_tag text NOT NULL DEFAULT 'doa' CHECK (intent_tag IN ('doa', 'friend', 'romance', 'confess')),
  social_handle text NOT NULL DEFAULT '' CHECK (char_length(coalesce(social_handle, '')) <= 48),
  replies jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(replies) = 'array' AND pg_column_size(replies) < 16000),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Idempotent upgrades for existing deployments
ALTER TABLE public.public_wishes
  ADD COLUMN IF NOT EXISTS intent_tag text NOT NULL DEFAULT 'doa';
ALTER TABLE public.public_wishes
  ADD COLUMN IF NOT EXISTS social_handle text NOT NULL DEFAULT '';
ALTER TABLE public.public_wishes
  ADD COLUMN IF NOT EXISTS replies jsonb NOT NULL DEFAULT '[]'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.public_wishes'::regclass
      AND conname = 'public_wishes_intent_tag_check'
  ) THEN
    ALTER TABLE public.public_wishes
      ADD CONSTRAINT public_wishes_intent_tag_check
      CHECK (intent_tag IN ('doa', 'friend', 'romance', 'confess'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.public_wishes'::regclass
      AND conname = 'public_wishes_social_handle_check'
  ) THEN
    ALTER TABLE public.public_wishes
      ADD CONSTRAINT public_wishes_social_handle_check
      CHECK (char_length(coalesce(social_handle, '')) <= 48);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.public_wishes'::regclass
      AND conname = 'public_wishes_replies_check'
  ) THEN
    ALTER TABLE public.public_wishes
      ADD CONSTRAINT public_wishes_replies_check
      CHECK (jsonb_typeof(replies) = 'array' AND pg_column_size(replies) < 16000);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_public_wishes_created_at
  ON public.public_wishes (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_public_wishes_intent_created
  ON public.public_wishes (intent_tag, created_at DESC);

ALTER TABLE public.public_wishes ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON TABLE public.public_wishes TO anon, authenticated;
GRANT UPDATE (replies) ON TABLE public.public_wishes TO anon, authenticated;
REVOKE DELETE ON TABLE public.public_wishes FROM anon, authenticated;

DROP POLICY IF EXISTS "public_wishes_public_read" ON public.public_wishes;
CREATE POLICY "public_wishes_public_read"
  ON public.public_wishes
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public_wishes_public_insert" ON public.public_wishes;
CREATE POLICY "public_wishes_public_insert"
  ON public.public_wishes
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(wish_text) BETWEEN 3 AND 160
    AND char_length(flower_id) BETWEEN 1 AND 40
    AND char_length(initials) BETWEEN 1 AND 32
    AND char_length(color_hex) BETWEEN 4 AND 16
    AND intent_tag IN ('doa', 'friend', 'romance', 'confess')
    AND char_length(coalesce(social_handle, '')) <= 48
    AND jsonb_typeof(coalesce(replies, '[]'::jsonb)) = 'array'
  );

DROP POLICY IF EXISTS "public_wishes_public_update" ON public.public_wishes;
CREATE POLICY "public_wishes_public_update"
  ON public.public_wishes
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (
    jsonb_typeof(coalesce(replies, '[]'::jsonb)) = 'array'
    AND pg_column_size(coalesce(replies, '[]'::jsonb)) < 16000
  );

-- =========================================================================
-- Permanent Tier Columns & Global Site Settings (Developer Suite)
-- =========================================================================
ALTER TABLE public.bouquets
  ADD COLUMN IF NOT EXISTS is_permanent boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tier text NOT NULL DEFAULT 'free';

UPDATE public.bouquets
SET is_permanent = true,
    tier = CASE WHEN tier = 'free' THEN 'permanent' ELSE tier END
WHERE expires_at IS NULL;

CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY CHECK (char_length(key) BETWEEN 1 AND 64),
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON TABLE public.site_settings TO anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.site_settings FROM anon, authenticated;

DROP POLICY IF EXISTS "site_settings_public_read" ON public.site_settings;
CREATE POLICY "site_settings_public_read"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- =========================================================================
-- Time-Capsule Email Notification Columns (Resend + Vercel Cron)
-- =========================================================================
ALTER TABLE public.bouquets
  ADD COLUMN IF NOT EXISTS capsule_open_at timestamptz,
  ADD COLUMN IF NOT EXISTS capsule_notify_email text,
  ADD COLUMN IF NOT EXISTS capsule_notified boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_bouquets_capsule_due
  ON public.bouquets (capsule_open_at)
  WHERE capsule_open_at IS NOT NULL
    AND capsule_notify_email IS NOT NULL
    AND capsule_notified = false;
