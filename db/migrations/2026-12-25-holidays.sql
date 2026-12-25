-- Lets databases from before the app became Sweden-only store holidays for new years. They still have a required
-- country_code and are unique per (country_code, date), while the app saves by date alone, so every save failed.
-- Removes nothing. Safe to run twice, and does nothing to country_code on a database created from schema.sql.
BEGIN;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = current_schema() AND table_name = 'national_holidays' AND column_name = 'country_code') THEN
    ALTER TABLE national_holidays ALTER COLUMN country_code SET DEFAULT 'SE';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'national_holidays'::regclass AND conname = 'national_holidays_date_key') THEN
    ALTER TABLE national_holidays ADD CONSTRAINT national_holidays_date_key UNIQUE (date);
  END IF;
END $$;

COMMIT;
