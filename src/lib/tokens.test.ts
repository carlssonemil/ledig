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

const APPROVED = {
  light: {
    bg: "#FFFFFF", surface: "#FFFFFF", "cell-empty": "#F8F8F6", field: "#F0F0EE", ink: "#262622", "ink-mute": "#66665F",
    hairline: "#E4E4E0", "cell-off": "#C6C6C1", "cell-normal": "#FFCE2B", "on-normal": "#2E2600", "cell-stored": "#5F92E8",
    "on-stored": "#07152F", "cell-extra": "#FF8F78", "on-extra": "#3B0E03", banner: "#FFE07A", "on-banner": "#3B3000",
    "banner-btn": "#3B3000", "on-banner-btn": "#FFE9A3", error: "#C4123F", "error-fill": "#C4123F", "on-error": "#FFFFFF",
  },
  dark: {
    bg: "#131312", surface: "#232321", "cell-empty": "#1E1E1C", field: "#32322F", ink: "#EDEDE8", "ink-mute": "#A3A39B",
    hairline: "#33332F", "cell-off": "#55554F", "cell-normal": "#F0C63C", "on-normal": "#241D00", "cell-stored": "#6A99E6",
    "on-stored": "#07152F", "cell-extra": "#EF8A74", "on-extra": "#330C02", banner: "#2A2611", "on-banner": "#FFFFFF",
    "banner-btn": "#F0C63C", "on-banner-btn": "#241D00", error: "#FF7D95", "error-fill": "#C4123F", "on-error": "#FFFFFF",
  },
}

const AA_TEXT: Array<[string, string]> = [
  ...["bg", "surface", "cell-empty", "field", "cell-off"].map((b): [string, string] => ["ink", b]),
  ...["bg", "surface", "field", "cell-empty"].map((b): [string, string] => ["ink-mute", b]),
  ...["bg", "surface", "cell-empty"].map((b): [string, string] => ["error", b]),
  ["on-error", "error-fill"],
  ["on-normal", "cell-normal"],
  ["on-stored", "cell-stored"],
  ["on-extra", "cell-extra"],
  ["on-banner", "banner"],
  ["on-banner-btn", "banner-btn"],
]

describe.each([
  ["light", light, APPROVED.light],
  ["dark", dark, APPROVED.dark],
])("%s palette", (_name, tokens, approved) => {
  it("has exactly the approved colours", () => {
    expect(tokens).toEqual(approved)
  })
  it.each(AA_TEXT)("%s on %s has contrast >= 4.5", (fg, bg) => {
    expect(ratio(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5)
  })
})
