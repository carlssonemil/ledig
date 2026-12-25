import { readFileSync, readdirSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const SRC = path.resolve(import.meta.dirname, "..")

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) return files(full)
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : []
  })
}
const sources = files(SRC).map((f) => ({ file: path.relative(SRC, f), text: readFileSync(f, "utf8") }))
const hits = (pattern: RegExp) => sources.filter((s) => pattern.test(s.text)).map((s) => s.file)

describe("what the code must not contain", () => {
  it("colours that bypass the tokens", () => {
    expect(hits(/\b(?:text|bg)-(?:white|black)(?!\/)\b|\bred-\d/)).toEqual([])
  })
  it("the old name on its own (Semesterår and other compounds are fine)", () => {
    expect(hits(/["'>]\s*Semester\s*["'<]/)).toEqual([])
  })
})
