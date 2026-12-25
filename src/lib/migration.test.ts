import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const read = (file: string) => readFileSync(path.resolve(import.meta.dirname, "../../db", file), "utf8")
const table = (sql: string) => sql.match(/CREATE TABLE IF NOT EXISTS day_marks \([\s\S]*?\n\);/)?.[0]

describe("2026-12-25 migration", () => {
  const migration = read("migrations/2026-12-25-ledig.sql")
  it("creates the same day_marks table as the schema", () => {
    expect(table(migration)).toBeDefined()
    expect(table(migration)).toBe(table(read("schema.sql")))
    expect(read("reset_db.sql")).toContain("day_marks")
  })
  it("is one transaction and drops nothing", () => {
    expect(migration).toMatch(/^BEGIN;$/m)
    expect(migration.trimEnd()).toMatch(/COMMIT;$/)
    expect(migration).not.toMatch(/\bDROP\b|\bDELETE FROM\b/i)
  })
})
