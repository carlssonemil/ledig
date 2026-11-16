import { readFileSync, readdirSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const SRC = path.resolve(import.meta.dirname, "..")

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) return files(full)
    return /\.tsx$/.test(name) && !name.endsWith(".test.tsx") ? [full] : []
  })
}
const sources = files(SRC).map((f) => ({ file: path.relative(SRC, f), text: readFileSync(f, "utf8") }))

describe("palette usage guards", () => {
  it("never uses the decoration-only --ink-soft for text", () => {
    const hits = sources.filter((s) => s.text.includes("text-ink-soft")).map((s) => s.file)
    expect(hits).toEqual([])
  })
  it("never hard-codes white text (it fails contrast on clay in both modes)", () => {
    const hits = sources.filter((s) => /text-white/.test(s.text)).map((s) => s.file)
    expect(hits).toEqual([])
  })
  it("never puts surface-coloured text on the accent fill", () => {
    const hits = sources
      .filter((s) => s.text.split("\n").some((l) => /bg-accent(?![-\w])/.test(l) && /text-surface/.test(l)))
      .map((s) => s.file)
    expect(hits).toEqual([])
  })
  it("keeps weekend numerals off --ink-soft in globals.css", () => {
    const css = readFileSync(path.join(SRC, "app/globals.css"), "utf8")
    const block = css.match(/\.mf-cell--weekend\s*{([^}]*)}/)?.[1] ?? ""
    expect(block).not.toContain("--ink-soft")
  })
})
