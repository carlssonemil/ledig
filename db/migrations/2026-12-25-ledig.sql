-- Ledig redesign: marks on calendar days, and settings that follow the new rules.
-- NOT applied automatically: review, then run once just before the new version goes live (psql -f / Neon SQL editor).
-- Safe to run twice, and the previous version of the app keeps working on the migrated database.
BEGIN;

CREATE TABLE IF NOT EXISTS day_marks (
  user_id UUID NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  date    DATE NOT NULL,
  kind    TEXT NOT NULL CONSTRAINT day_marks_kind_check CHECK (kind IN ('half', 'work')),
  PRIMARY KEY (user_id, date)
);

-- The changes to existing rows happen once. The column default tells whether they are already done, so a second run
-- never undoes choices made in the new version.
DO $$ BEGIN
  IF (SELECT column_default FROM information_schema.columns
      WHERE table_name = 'user_settings' AND column_name = 'eves_are_full_days_off' AND table_schema = current_schema()) = 'false' THEN

    -- Planned half-days stay visible as half-days in the calendar. They cost a full day from now on.
    INSERT INTO day_marks (user_id, date, kind)
    SELECT user_id, date, 'half' FROM planned_days WHERE is_half_day
    ON CONFLICT (user_id, date) DO NOTHING;

    -- The holiday data already makes the eves free for everyone, so everyone keeps them free.
    UPDATE user_settings SET eves_are_full_days_off = TRUE;

    -- "manual" meant: no automatic half-days.
    UPDATE user_settings SET half_days_enabled = FALSE, half_day_rule_description = NULL
    WHERE half_day_rule_description = 'manual';

    ALTER TABLE user_settings ALTER COLUMN eves_are_full_days_off SET DEFAULT TRUE;
  END IF;
END $$;

COMMIT;
