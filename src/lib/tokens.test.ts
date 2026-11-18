import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const css = readFileSync(path.resolve(import.meta.dirname, "../app/globals.css"), "utf8")

function block(selector: RegExp): string {
  const m = css.match(selector)
  if (!m) throw new Error(`block not found: ${selector}`)
  return m[1]
}

function hexTokens(body: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) out[m[1]] = m[2]
  return out
}

const light = hexTokens(block(/@layer base\s*{\s*:root\s*{([^}]*)}/))
const dark = hexTokens(block(/\.dark\s*{([^}]*)}/))

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
}
function ratio(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

const AA_TEXT: Array<[string, string]> = [
  ["ink", "bg"],
  ["ink-mute", "bg"],
  ["ink-mute", "cell-empty"],
  ["on", "cell-normal"],
  ["on", "cell-stored"],
  ["on", "cell-extra"],
  ["warn", "bg"],
  ...(["normal", "stored", "extra"] as const).flatMap((p): Array<[string, string]> => [
    ["ink", `cell-${p}-soft`],
    ["ink-mute", `cell-${p}-soft`],
  ]),
]

describe.each([
  ["light", light],
  ["dark", dark],
])("%s palette", (_name, tokens) => {
  it.each(AA_TEXT)("%s on %s has contrast >= 4.5", (fg, bg) => {
    expect(tokens[fg], `--${fg} missing`).toBeDefined()
    expect(tokens[bg], `--${bg} missing`).toBeDefined()
    expect(ratio(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5)
  })

  it("accent-ink on bg has contrast >= 3 (large greeting figure only)", () => {
    expect(ratio(tokens["accent-ink"], tokens["bg"])).toBeGreaterThanOrEqual(3)
  })
})

describe("dark palette completeness", () => {
  it("overrides every hex colour token the light palette defines", () => {
    const missing = Object.keys(light).filter((k) => !(k in dark))
    expect(missing).toEqual([])
  })
})
