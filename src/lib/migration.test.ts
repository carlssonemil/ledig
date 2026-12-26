import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const read = (file: string) => readFileSync(path.resolve(import.meta.dirname, "../../db", file), "utf8")
const table = (sql: string) => sql.match(/CREATE TABLE IF NOT EXISTS day_marks \([\s\S]*?\n\);/)?.[0]

describe("2026-12-25 migration", () => {
  const migration = read("migrations/2026-12-25-ledig.sql")
  it("creates the same day_marks table as the schema", () => {
    expect(table(migration)).toBeDefined()
    // The later login migration moves the reference
    expect(table(migration)?.replace("neon_auth.user(id)", 'better_auth."user"(id)')).toBe(table(read("schema.sql")))
    expect(read("reset_db.sql")).toContain("day_marks")
  })
  it("is one transaction and drops nothing", () => {
    expect(migration).toMatch(/^BEGIN;$/m)
    expect(migration.trimEnd()).toMatch(/COMMIT;$/)
    expect(migration).not.toMatch(/\bDROP\b|\bDELETE FROM\b/i)
  })
})

describe("2026-12-26 login migration", () => {
  const migration = read("migrations/2026-12-26-login.sql")
  const authTables = (sql: string) => sql.match(/CREATE SCHEMA IF NOT EXISTS better_auth;[\s\S]*?verification_identifier_idx.*;/)?.[0]
  it("creates the same login tables as the schema", () => {
    expect(authTables(migration)).toBeDefined()
    expect(authTables(migration)).toBe(authTables(read("schema.sql")))
  })
  it("is one transaction and deletes nothing", () => {
    expect(migration).toMatch(/^BEGIN;$/m)
    expect(migration.trimEnd()).toMatch(/COMMIT;$/)
    expect(migration).not.toMatch(/\bDROP (TABLE|SCHEMA)\b|\bDELETE FROM\b/i)
  })
})
