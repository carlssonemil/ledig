# Semester

Vacation planner for Swedish employees. Set up your leave entitlement once, then plan days on a year heatmap that knows about Swedish public holidays, half-day eves and your working week. The UI is in Swedish.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Base UI + shadcn-style components, Neon Postgres and Neon Auth.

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

Enable Neon Auth on the database first, then apply `db/schema.sql` (`db/reset_db.sql` wipes the app tables).

## Scripts

| Command | |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint (flat config, `eslint-config-next`) |

More detail on architecture and conventions is in `CLAUDE.md`; visual language in `DESIGN.md`, product intent in `PRODUCT.md`.
