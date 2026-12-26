import { betterAuth } from "better-auth"
import { nextCookies } from "better-auth/next-js"
import { PostgresDialect, type PostgresPool } from "kysely"
import { getPool } from "@/lib/db-tx"
import { reportServerError } from "@/lib/monitoring/server"

/** Google login. The tables are in the schema `better_auth` (db/schema.sql). */
export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  database: {
    // Neon's pool works like the one from `pg`, but its types differ
    dialect: new PostgresDialect({ pool: async () => getPool() as unknown as PostgresPool }),
    type: "postgres",
    schemaName: "better_auth",
  },
  advanced: {
    // Migrations keep the tables in step, so there's no need to ask the database at every cold start.
    database: { generateId: "uuid", validateSchema: false },
  },
  // Pages can't save cookies, so a login isn't renewed: it lasts a year from when it was made.
  session: { expiresIn: 60 * 60 * 24 * 365, disableSessionRefresh: true },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    },
  },
  // Ledig doesn't use it, and it would save a name or picture of any size.
  disabledPaths: ["/update-user"],
  // For expired or repeated login attempts, where the errorCallbackURL is unknown
  onAPIError: { errorURL: "/sign-in" },
  logger: {
    // Better Auth answers most failures itself, so Next.js never sees them. It does log them all.
    log: (level, message, ...details) => {
      if (level !== "error") return console.warn("[auth]", message, ...details)
      reportServerError("auth", details.find((detail) => detail instanceof Error) ?? new Error(message))
    },
  },
  rateLimit: { storage: "database" }, // counts in memory don't work on serverless
  plugins: [nextCookies()], // must be last
})
