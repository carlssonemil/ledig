-- Days per year that change from one vacation year to another. Without a row, user_settings.annual_days applies.
-- NOT applied automatically: review, then run once just before the new version goes live (psql -f / Neon SQL editor).
-- Safe to run twice, and the previous version of the app keeps working on the migrated database.
BEGIN;

CREATE TABLE IF NOT EXISTS annual_days (
  user_id   UUID NOT NULL REFERENCES better_auth."user"(id) ON DELETE CASCADE,
  from_year INT NOT NULL CONSTRAINT annual_days_from_year_check CHECK (from_year BETWEEN 1999 AND 2101),
  days      NUMERIC(5,1) NOT NULL CONSTRAINT annual_days_days_check CHECK (days >= 0),
  PRIMARY KEY (user_id, from_year)
);

COMMIT;
