-- Removes planned_days.is_half_day. Nothing has read it since Ledig: a vacation day costs a full day, and half-days
-- are kept in day_marks. The version before Ledig does not work on the database after this.
-- Safe to run twice. Needs 2026-12-25-ledig.sql first, which copies planned half-days to day_marks.
BEGIN;

DO $$ BEGIN
  IF to_regclass('day_marks') IS NULL THEN
    RAISE EXCEPTION 'Run 2026-12-25-ledig.sql first: it copies planned half-days to day_marks';
  END IF;
END $$;

ALTER TABLE planned_days DROP COLUMN IF EXISTS is_half_day;

COMMIT;
