-- ArchitectIQ PostgreSQL Schema
-- Run once on a fresh database

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─────────────────────────────────────────────────────────────
-- USERS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clerk_id      TEXT UNIQUE NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  plan_tier     TEXT NOT NULL DEFAULT 'free'
                  CHECK (plan_tier IN ('free', 'premium', 'team', 'enterprise')),
  referral_code TEXT UNIQUE DEFAULT substring(md5(random()::text), 1, 8),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id      UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT,
  company      TEXT,
  role         TEXT,
  timezone     TEXT DEFAULT 'UTC',
  avatar_url   TEXT,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────
-- SUBSCRIPTIONS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscriptions (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stripe_customer_id  TEXT,
  stripe_sub_id       TEXT,
  plan                TEXT NOT NULL DEFAULT 'free',
  status              TEXT NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active', 'canceled', 'past_due', 'trialing')),
  current_period_end  TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────
-- XP LEDGER  (append-only — never update rows)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS xp_ledger (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount      INT NOT NULL,
  source      TEXT NOT NULL,  -- 'quiz', 'lesson', 'case_study', 'ai_eval', 'streak_bonus', 'badge'
  content_id  UUID,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_xp_ledger_user ON xp_ledger(user_id);
CREATE INDEX IF NOT EXISTS idx_xp_ledger_created ON xp_ledger(created_at DESC);

-- ─────────────────────────────────────────────────────────────
-- STREAKS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS streaks (
  user_id              UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  current_streak       INT NOT NULL DEFAULT 0,
  longest_streak       INT NOT NULL DEFAULT 0,
  last_activity_date   DATE,
  shields_remaining    INT NOT NULL DEFAULT 0,
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────
-- BADGES
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS badges (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_type  TEXT NOT NULL,
  earned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_badges_user_type ON badges(user_id, badge_type);

-- ─────────────────────────────────────────────────────────────
-- CONTENT ITEMS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS content_items (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug              TEXT UNIQUE NOT NULL,
  type              TEXT NOT NULL
                      CHECK (type IN ('lesson', 'problem', 'case_study', 'quiz_question', 'exercise')),
  track             TEXT NOT NULL
                      CHECK (track IN ('system_design', 'ml_system_design', 'genai')),
  level             TEXT NOT NULL
                      CHECK (level IN ('beginner', 'intermediate', 'advanced', 'expert')),
  title             TEXT NOT NULL,
  concept_tags      TEXT[] NOT NULL DEFAULT '{}',
  prerequisites     UUID[] NOT NULL DEFAULT '{}',
  estimated_minutes INT NOT NULL DEFAULT 5,
  xp_reward         INT NOT NULL DEFAULT 10,
  content_url       TEXT,          -- S3 path or local path
  content_body      TEXT,          -- inline markdown (dev mode)
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_track_level ON content_items(track, level);
CREATE INDEX IF NOT EXISTS idx_content_type ON content_items(type);

-- ─────────────────────────────────────────────────────────────
-- USER CONTENT PROGRESS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_content_progress (
  user_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content_id           UUID NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  status               TEXT NOT NULL DEFAULT 'not_started'
                         CHECK (status IN ('not_started', 'in_progress', 'completed')),
  score                FLOAT,
  attempts             INT NOT NULL DEFAULT 0,
  last_seen_at         TIMESTAMPTZ,
  time_spent_seconds   INT NOT NULL DEFAULT 0,
  -- SM-2 spaced repetition fields
  easiness_factor      FLOAT NOT NULL DEFAULT 2.5,
  interval_days        INT NOT NULL DEFAULT 1,
  next_review_date     DATE,
  PRIMARY KEY (user_id, content_id)
);

CREATE INDEX IF NOT EXISTS idx_progress_user ON user_content_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_progress_next_review ON user_content_progress(user_id, next_review_date);

-- ─────────────────────────────────────────────────────────────
-- LEADERBOARD SNAPSHOTS  (materialized, refreshed every 15 min)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS leaderboard_snapshots (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  period      TEXT NOT NULL CHECK (period IN ('daily', 'weekly', 'all_time')),
  scope       TEXT NOT NULL DEFAULT 'global',  -- 'global' or track name
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  xp          INT NOT NULL,
  rank        INT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_period_scope ON leaderboard_snapshots(period, scope, rank);

-- ─────────────────────────────────────────────────────────────
-- AI EVALUATIONS  (audit log)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ai_evaluations (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content_id      UUID REFERENCES content_items(id),
  answer_text     TEXT NOT NULL,
  score           FLOAT,
  rubric_scores   JSONB,   -- {requirements: 8, scale_estimation: 7, ...}
  feedback_json   JSONB,
  model_used      TEXT,
  tokens_used     INT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_evals_user ON ai_evaluations(user_id);
