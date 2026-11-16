-- Hardening migration for existing databases. Idempotent; runs in one transaction.
-- NOT applied automatically: review, then run once (psql -f / Neon SQL editor).
-- Fails (and rolls back) if existing rows violate the new CHECK constraints; fix those rows first.
BEGIN;

DO $$ BEGIN
  CREATE TYPE pool_type AS ENUM ('normal', 'stored', 'extra');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 1. De-duplicate normal pools: keep the oldest per user, move planned days onto it, delete the rest.
CREATE TEMP TABLE _dup_normal_pools ON COMMIT DROP AS
SELECT id,
       first_value(id) OVER (PARTITION BY user_id ORDER BY created_at, id) AS keep_id,
       row_number()    OVER (PARTITION BY user_id ORDER BY created_at, id) AS rn
FROM vacation_day_pools
WHERE pool_type = 'normal';

UPDATE planned_days pd SET pool_id = d.keep_id
FROM _dup_normal_pools d
WHERE d.rn > 1 AND pd.pool_id = d.id;

DELETE FROM vacation_day_pools p
USING _dup_normal_pools d
WHERE d.rn > 1 AND p.id = d.id;

-- 2. CHECK constraints.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_settings_annual_days_check') THEN
    ALTER TABLE user_settings ADD CONSTRAINT user_settings_annual_days_check CHECK (annual_days >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_settings_accrual_day_check') THEN
    ALTER TABLE user_settings ADD CONSTRAINT user_settings_accrual_day_check CHECK (accrual_day BETWEEN 1 AND 31);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_settings_accrual_month_check') THEN
    ALTER TABLE user_settings ADD CONSTRAINT user_settings_accrual_month_check CHECK (accrual_month BETWEEN 1 AND 12);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_settings_working_days_check') THEN
    ALTER TABLE user_settings ADD CONSTRAINT user_settings_working_days_check CHECK (working_days <@ ARRAY[0,1,2,3,4,5,6]);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vacation_day_pools_day_count_check') THEN
    ALTER TABLE vacation_day_pools ADD CONSTRAINT vacation_day_pools_day_count_check CHECK (day_count >= 0);
  END IF;
END $$;

-- 3. Indexes: drop the unnamed duplicates of UNIQUE-constraint indexes, add the useful ones.
DROP INDEX IF EXISTS planned_days_user_id_date_idx;
DROP INDEX IF EXISTS national_holidays_date_idx;
CREATE INDEX IF NOT EXISTS vacation_day_pools_user_id_idx ON vacation_day_pools (user_id);
CREATE INDEX IF NOT EXISTS planned_days_pool_id_idx ON planned_days (pool_id);
CREATE UNIQUE INDEX IF NOT EXISTS vacation_day_pools_one_normal_per_user
  ON vacation_day_pools (user_id) WHERE pool_type = 'normal';

-- 4. updated_at maintenance.
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS user_settings_set_updated_at ON user_settings;
CREATE TRIGGER user_settings_set_updated_at BEFORE UPDATE ON user_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS planned_days_set_updated_at ON planned_days;
CREATE TRIGGER planned_days_set_updated_at BEFORE UPDATE ON planned_days
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
