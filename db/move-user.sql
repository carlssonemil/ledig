-- Moves everything one user has planned to another account, then deletes the old account.
-- Used when someone's old login and their Google account have different email addresses.
--
--   psql "$DATABASE_URL" -v old="old@example.com" -v new="new@example.com" -f db/move-user.sql
--
-- The new account must have logged in once. It stops, changing nothing, if either account is missing or if the new
-- one already has planned something.

\set ON_ERROR_STOP on
BEGIN;

SELECT set_config('move.old', :'old', true), set_config('move.new', :'new', true) \g /dev/null

DO $$
DECLARE
  old_id UUID := (SELECT id FROM neon_auth."user" WHERE email = lower(current_setting('move.old')));
  new_id UUID := (SELECT id FROM neon_auth."user" WHERE email = lower(current_setting('move.new')));
BEGIN
  IF old_id IS NULL THEN RAISE EXCEPTION 'The old account does not exist'; END IF;
  IF new_id IS NULL THEN RAISE EXCEPTION 'The new account does not exist. Log in with it once first'; END IF;
  IF old_id = new_id THEN RAISE EXCEPTION 'That is the same account, so there is nothing to move'; END IF;
  IF EXISTS (SELECT FROM planned_days WHERE user_id = new_id) THEN
    RAISE EXCEPTION 'The new account already has planned days';
  END IF;

  -- What setup may have saved in the new account
  DELETE FROM day_marks WHERE user_id = new_id;
  DELETE FROM vacation_day_pools WHERE user_id = new_id;
  DELETE FROM user_settings WHERE user_id = new_id;

  UPDATE user_settings SET user_id = new_id WHERE user_id = old_id;
  UPDATE vacation_day_pools SET user_id = new_id WHERE user_id = old_id;
  UPDATE planned_days SET user_id = new_id WHERE user_id = old_id;
  UPDATE day_marks SET user_id = new_id WHERE user_id = old_id;

  DELETE FROM neon_auth."user" WHERE id = old_id;
END $$;

SELECT u.email,
  (SELECT count(*) FROM user_settings WHERE user_id = u.id) AS settings,
  (SELECT count(*) FROM vacation_day_pools WHERE user_id = u.id) AS batches,
  (SELECT count(*) FROM planned_days WHERE user_id = u.id) AS planned_days,
  (SELECT count(*) FROM day_marks WHERE user_id = u.id) AS marks
FROM neon_auth."user" u WHERE u.email = lower(:'new');

COMMIT;
