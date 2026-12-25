-- Semester DB schema (idempotent: safe to re-run on an empty or existing database).
-- Requires Neon Auth to be enabled first (creates neon_auth schema and neon_auth.user table).
--
-- Existing installs: run db/migrations/2026-11-16-hardening.sql to add the constraints, indexes and
-- triggers below to tables that already exist (CREATE TABLE IF NOT EXISTS does not alter them), then
-- db/migrations/2026-12-25-ledig.sql and db/migrations/2026-12-25-holidays.sql.

DO $$ BEGIN
  CREATE TYPE pool_type AS ENUM ('normal', 'stored', 'extra');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS user_settings (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                   UUID NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  annual_days               NUMERIC(5,1) NOT NULL DEFAULT 25 CONSTRAINT user_settings_annual_days_check CHECK (annual_days >= 0),
  accrual_day               INT NOT NULL DEFAULT 1 CONSTRAINT user_settings_accrual_day_check CHECK (accrual_day BETWEEN 1 AND 31),
  accrual_month             INT NOT NULL DEFAULT 1 CONSTRAINT user_settings_accrual_month_check CHECK (accrual_month BETWEEN 1 AND 12),
  working_days              INT[] NOT NULL DEFAULT '{1,2,3,4,5}' CONSTRAINT user_settings_working_days_check CHECK (working_days <@ ARRAY[0,1,2,3,4,5,6]),
  half_days_enabled         BOOL NOT NULL DEFAULT FALSE,
  half_day_rule_description TEXT DEFAULT 'before_all',
  eves_are_full_days_off    BOOL NOT NULL DEFAULT TRUE,
  onboarding_complete       BOOL NOT NULL DEFAULT FALSE,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

CREATE TABLE IF NOT EXISTS vacation_day_pools (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  pool_type    pool_type NOT NULL DEFAULT 'normal',
  label        TEXT,
  day_count    NUMERIC(5,1) NOT NULL DEFAULT 0 CONSTRAINT vacation_day_pools_day_count_check CHECK (day_count >= 0),
  accrual_date DATE NOT NULL,
  expiry_date  DATE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS planned_days (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  date        DATE NOT NULL,
  pool_id     UUID NOT NULL REFERENCES vacation_day_pools(id) ON DELETE RESTRICT,
  label       TEXT,
  is_half_day BOOL NOT NULL DEFAULT FALSE, -- unused since 2026-12-25 (see day_marks); to be dropped
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, date)
);

-- Days the user marked by hand: a half-day, or an ordinary workday although the settings say otherwise.
CREATE TABLE IF NOT EXISTS day_marks (
  user_id UUID NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  date    DATE NOT NULL,
  kind    TEXT NOT NULL CONSTRAINT day_marks_kind_check CHECK (kind IN ('half', 'work')),
  PRIMARY KEY (user_id, date)
);

CREATE TABLE IF NOT EXISTS national_holidays (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date         DATE NOT NULL,
  name         TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (date)
);

-- UNIQUE (user_id), UNIQUE (user_id, date) and UNIQUE (date) already provide their own indexes.
CREATE INDEX IF NOT EXISTS vacation_day_pools_user_id_idx ON vacation_day_pools (user_id);
CREATE INDEX IF NOT EXISTS planned_days_pool_id_idx ON planned_days (pool_id);
-- Exactly one normal pool per user.
CREATE UNIQUE INDEX IF NOT EXISTS vacation_day_pools_one_normal_per_user
  ON vacation_day_pools (user_id) WHERE pool_type = 'normal';

DROP TRIGGER IF EXISTS user_settings_set_updated_at ON user_settings;
CREATE TRIGGER user_settings_set_updated_at BEFORE UPDATE ON user_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS planned_days_set_updated_at ON planned_days;
CREATE TRIGGER planned_days_set_updated_at BEFORE UPDATE ON planned_days
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
