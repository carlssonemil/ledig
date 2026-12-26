-- Moves the login from Neon Auth into the app (Better Auth). Run it just before releasing the version that needs it.
--
-- Everyone keeps their id, so everything they've planned stays theirs. They have to log in again, with a Google
-- account that has the same email address. Someone who wants another address: change `email` in better_auth."user"
-- before they log in the first time.
--
-- The version from before still works afterwards for those who already have an account, but nobody new can sign up in it.
-- neon_auth is left as it was. Can be run again without harm.

BEGIN;

CREATE SCHEMA IF NOT EXISTS better_auth;

CREATE TABLE IF NOT EXISTS better_auth."user" (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  "emailVerified" BOOLEAN NOT NULL,
  image           TEXT,
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS better_auth.session (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "expiresAt" TIMESTAMPTZ NOT NULL,
  token       TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId"    UUID NOT NULL REFERENCES better_auth."user"(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS better_auth.account (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "accountId"             TEXT NOT NULL,
  "providerId"            TEXT NOT NULL,
  "userId"                UUID NOT NULL REFERENCES better_auth."user"(id) ON DELETE CASCADE,
  "accessToken"           TEXT,
  "refreshToken"          TEXT,
  "idToken"               TEXT,
  "accessTokenExpiresAt"  TIMESTAMPTZ,
  "refreshTokenExpiresAt" TIMESTAMPTZ,
  scope                   TEXT,
  password                TEXT,
  "createdAt"             TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt"             TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS better_auth.verification (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier  TEXT NOT NULL,
  value       TEXT NOT NULL,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS better_auth."rateLimit" (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key           TEXT NOT NULL UNIQUE,
  count         INTEGER NOT NULL,
  "lastRequest" BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS session_user_id_idx ON better_auth.session ("userId");
CREATE INDEX IF NOT EXISTS account_user_id_idx ON better_auth.account ("userId");
CREATE INDEX IF NOT EXISTS verification_identifier_idx ON better_auth.verification (identifier);

-- Verified, because Better Auth only connects a Google account to an address that is. The passwords and logins from
-- before aren't copied, so whoever owns the address at Google is the only one who gets in.
INSERT INTO better_auth."user" (id, name, email, "emailVerified", image, "createdAt", "updatedAt")
SELECT id, name, lower(email), true, image, "createdAt", "updatedAt" FROM neon_auth."user" u
WHERE EXISTS (SELECT FROM public.user_settings WHERE user_id = u.id)
ON CONFLICT DO NOTHING;

ALTER TABLE user_settings DROP CONSTRAINT IF EXISTS user_settings_user_id_fkey,
  ADD CONSTRAINT user_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES better_auth."user"(id) ON DELETE CASCADE;
ALTER TABLE vacation_day_pools DROP CONSTRAINT IF EXISTS vacation_day_pools_user_id_fkey,
  ADD CONSTRAINT vacation_day_pools_user_id_fkey FOREIGN KEY (user_id) REFERENCES better_auth."user"(id) ON DELETE CASCADE;
ALTER TABLE planned_days DROP CONSTRAINT IF EXISTS planned_days_user_id_fkey,
  ADD CONSTRAINT planned_days_user_id_fkey FOREIGN KEY (user_id) REFERENCES better_auth."user"(id) ON DELETE CASCADE;
ALTER TABLE day_marks DROP CONSTRAINT IF EXISTS day_marks_user_id_fkey,
  ADD CONSTRAINT day_marks_user_id_fkey FOREIGN KEY (user_id) REFERENCES better_auth."user"(id) ON DELETE CASCADE;

COMMIT;
