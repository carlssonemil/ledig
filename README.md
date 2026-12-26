# Ledig

Know how many vacation days you have left, and when you're off next.

A vacation planner for Swedish employees. Set up your vacation once, then see and plan the whole year in one calendar that knows Swedish red days, eves, half-days and your working week. The UI is in Swedish, with light and dark themes.

Live at [ledig.emca.app](https://ledig.emca.app). The app was called Semester until December 2026.

## Features

- **The year at a glance.** Days left, next vacation, twelve months and a list of what's planned.
- **Three kinds of days.** Normal (per vacation year), saved and extra, each with its own colour. Saved and extra days come in batches with an optional expiry date, and the one that expires first is used first.
- **Planning and editing in dialogs**, with undo for every change to the calendar.
- **Half-days and marks.** Half-days follow your rule or are marked by hand. A vacation day always costs one whole day. Free days can be marked as workdays.
- **Any vacation year.** It can start on any date. When that isn't 1 January, press the year in the title to switch between vacation year and calendar year.
- **Swedish holidays** from Nager.Date, cached in the database.
- **Your data is yours.** Download it, sign out other devices or delete the account from the account menu.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Base UI, Neon Postgres (raw SQL), Neon Auth with Google login, Sentry, Vitest. Hosted on Vercel in Frankfurt (`vercel.json`), next to the database.

## Getting started

```bash
npm install          # .npmrc enables legacy-peer-deps (vitest 5 vs a better-auth peer range)
# create .env.local with the variables below
npm run dev
```

Environment variables in `.env.local`:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string |
| `NEON_AUTH_BASE_URL` | Neon Auth endpoint |
| `NEON_AUTH_COOKIE_SECRET` | Secret used to sign the auth session cookie |

Use the `development` branch in Neon, never production: it has its own `DATABASE_URL` and `NEON_AUTH_BASE_URL`. Production doesn't accept logins from localhost.

Only set in production, on Vercel:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SENTRY_DSN` | Where error reports are sent. Without it nothing is sent |
| `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` | Lets builds upload source maps |
| `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_REPO` | The GitHub app behind "Rapportera ett problem" |

## Database

Enable Neon Auth on the database first, then apply `db/schema.sql`. It is idempotent.

- **New database:** run `db/schema.sql`.
- **Existing database:** run the files in `db/migrations/` that haven't been run yet, in this order.
  1. `2026-11-16-hardening.sql` removes duplicate normal pools, then adds CHECK constraints and the unique index.
  2. `2026-12-25-ledig.sql` adds `day_marks`, keeps planned half-days as marks and makes the eves free.
  3. `2026-12-25-holidays.sql` lets older databases save holidays for new years.
  4. `2026-12-25-drop-half-day.sql` removes `planned_days.is_half_day`. It refuses to run before number 2. The version of the app from before Ledig doesn't work after it.
- **Start over:** `db/reset_db.sql` drops the app tables. Run `db/schema.sql` afterwards.

Every migration can be run again without harm. They are applied by hand and never from scripts.

## Google login

Neon Auth handles the login. In production it needs its own Google client: [create one](https://console.cloud.google.com/auth/clients) of the type web application, with `<NEON_AUTH_BASE_URL>/callback/google` as the redirect address, and give its id and secret to Neon. The `development` branch uses Neon's shared keys.

`db/move-user.sql` moves everything from one account to another, for someone whose Google account has another email address than their old login.

## Backups

Every night, GitHub Actions saves an encrypted copy of the database and keeps it for 30 days (`.github/workflows/backup.yml`). GitHub emails you if it fails. To make one right away, run `gh workflow run backup.yml`.

This repo is public, so anyone with a GitHub account can download the files. They can only be opened with the private key that belongs to `db/backup-key.pub`, which is the same key as Stark's. Keep it in a password manager: without it the files are useless, and if it leaks, every copy anyone has downloaded can be read. In that case, make a new key pair. Logins, Google's keys and signing keys are never included.

**Restoring.** If something went wrong in the last few hours, try Neon's own restore first. It loses less.

1. `brew install age postgresql@18`, and put `/opt/homebrew/opt/postgresql@18/bin` first in your `PATH`.
2. Create a new Neon project in Frankfurt with Neon Auth, but no tables.
3. Find the backup with `gh run list --workflow backup.yml` and download it with `gh run download <run id> --name backup`.
4. Run it with the direct address of the new database (without `-pooler`):
   ```bash
   DATABASE_URL="..." db/restore.sh ledig-<date>.dump.age <private key file>
   ```
5. Set up Google login and trusted domains in the new project, point `DATABASE_URL` and `NEON_AUTH_BASE_URL` on Vercel to it and redeploy. People should get their account back when they log in with Google, because the email address is the same. Try it with your own account first.
6. Delete again any accounts that were deleted after the backup was made.

**Setup.** Create the read-only login as the database owner, save its direct address and turn the workflow on:

```bash
psql "$DATABASE_URL" -v password="<a long random password>" -f db/backup-role.sql
gh secret set BACKUP_DATABASE_URL
gh variable set BACKUP_ENABLED --body true
```

## User reports

"Rapportera ett problem" creates a public issue labelled `user report` in this repo. It's sent by a GitHub app with one permission, **Issues, read and write**. Without a name, email address or user id: only a code that tells senders apart.

## Releasing

Vercel builds every branch and releases `main`. Run a migration that adds something just before merging the code that needs it, and one that removes something only after the live version has stopped using it. A new address for the site must also be added to the trusted domains in Neon Auth, or login won't work there.

## Scripts

| Command | |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint (flat config, `eslint-config-next`) |
| `npx tsc --noEmit` | Type check |

## Docs

Architecture and conventions are in `CLAUDE.md`, the visual language in `DESIGN.md` and product intent in `PRODUCT.md`.

## Author

Emil Carlsson, [emilcarlsson.se](https://emilcarlsson.se)
