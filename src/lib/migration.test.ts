import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const read = (file: string) => readFileSync(path.resolve(import.meta.dirname, "../../db", file), "utf8")
const table = (sql: string, name = "day_marks") => sql.match(new RegExp(`CREATE TABLE IF NOT EXISTS ${name} \\([\\s\\S]*?\\n\\);`))?.[0]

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

describe("2026-12-26 migration for days per year", () => {
  const migration = read("migrations/2026-12-26-annual-days.sql")
  it("creates the same table as the schema", () => {
    expect(table(migration, "annual_days")).toBeDefined()
    expect(table(migration, "annual_days")).toBe(table(read("schema.sql"), "annual_days"))
    expect(read("reset_db.sql")).toContain("annual_days")
  })
  it("is one transaction and drops nothing", () => {
    expect(migration).toMatch(/^BEGIN;$/m)
    expect(migration.trimEnd()).toMatch(/COMMIT;$/)
    expect(migration).not.toMatch(/\bDROP\b|\bDELETE FROM\b|\bUPDATE\b/i)
  })
})

describe("2026-12-26 migration for saved days", () => {
  const migration = read("migrations/2026-12-26-saved-days.sql")
  const schema = read("schema.sql")
  const squeeze = (sql: string) => sql.replace(/\s+/g, " ")
  it("adds the same columns and index as the schema", () => {
    const columns = [...migration.matchAll(/ALTER TABLE (\w+) ADD COLUMN IF NOT EXISTS (.*);/g)]
    expect(columns).toHaveLength(4)
    for (const [, name, column] of columns) expect(squeeze(table(schema, name)!)).toContain(` ${column},`)
    const index = migration.match(/CREATE UNIQUE INDEX[\s\S]*?;/)![0]
    expect(schema).toContain(index)
  })
  it("is one transaction, drops nothing and changes no rows", () => {
    expect(migration).toMatch(/^BEGIN;$/m)
    expect(migration.trimEnd()).toMatch(/COMMIT;$/)
    expect(migration).not.toMatch(/\bDROP\b|\bDELETE FROM\b|\bUPDATE\b/i)
  })
})
