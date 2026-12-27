-- Saves leftover days from one vacation year to the next: which year a batch comes from, and the two settings.
-- NOT applied automatically: review, then run once just before the new version goes live (psql -f / Neon SQL editor).
-- Safe to run twice, and the previous version of the app keeps working on the migrated database.
BEGIN;

ALTER TABLE vacation_day_pools ADD COLUMN IF NOT EXISTS saved_from INT;
ALTER TABLE vacation_day_pools ADD COLUMN IF NOT EXISTS follows_year BOOL NOT NULL DEFAULT FALSE;
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS auto_save BOOL NOT NULL DEFAULT TRUE;
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS auto_save_limit INT CONSTRAINT user_settings_auto_save_limit_check CHECK (auto_save_limit >= 0);

-- One batch per vacation year.
CREATE UNIQUE INDEX IF NOT EXISTS vacation_day_pools_one_saved_per_year
  ON vacation_day_pools (user_id, saved_from) WHERE saved_from IS NOT NULL;

COMMIT;
