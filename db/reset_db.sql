-- Reset script: DROPS all Semester-owned objects (and their data). It does NOT recreate them:
-- run db/schema.sql afterwards. The accounts in better_auth are left untouched.

DROP TABLE IF EXISTS day_marks CASCADE;
DROP TABLE IF EXISTS planned_days CASCADE;
DROP TABLE IF EXISTS vacation_day_pools CASCADE;
DROP TABLE IF EXISTS annual_days CASCADE;
DROP TABLE IF EXISTS user_settings CASCADE;
DROP TABLE IF EXISTS national_holidays CASCADE;

DROP FUNCTION IF EXISTS set_updated_at() CASCADE;
DROP TYPE IF EXISTS pool_type CASCADE;
