import { describe, expect, it } from "vitest"
import { parseThemePreference, resolveTheme, themeInitScript } from "@/lib/theme"

describe("parseThemePreference", () => {
  it("accepts the three known values", () => {
    expect(parseThemePreference("dark")).toBe("dark")
    expect(parseThemePreference("light")).toBe("light")
    expect(parseThemePreference("system")).toBe("system")
  })
  it("falls back to system for anything else", () => {
    expect(parseThemePreference("banana")).toBe("system")
    expect(parseThemePreference(null)).toBe("system")
    expect(parseThemePreference(undefined)).toBe("system")
  })
})

describe("resolveTheme", () => {
  it("follows the system only when preference is system", () => {
    expect(resolveTheme("system", true)).toBe("dark")
    expect(resolveTheme("system", false)).toBe("light")
    expect(resolveTheme("light", true)).toBe("light")
    expect(resolveTheme("dark", false)).toBe("dark")
  })
})

function runScript(opts: { stored?: string | null; throws?: boolean; systemDark: boolean }) {
  const classes = new Set<string>()
  const doc = {
    documentElement: {
      classList: {
        toggle: (c: string, on?: boolean) => {
          if (on) classes.add(c)
          else classes.delete(c)
        },
        add: (c: string) => classes.add(c),
        remove: (c: string) => classes.delete(c),
      },
      style: {} as Record<string, string>,
    },
  }
  const storage = {
    getItem: () => {
      if (opts.throws) throw new Error("blocked")
      return opts.stored ?? null
    },
  }
  const win = { matchMedia: () => ({ matches: opts.systemDark }) }
  new Function("document", "localStorage", "window", themeInitScript)(doc, storage, win)
  return { dark: classes.has("dark"), style: doc.documentElement.style }
}

describe("themeInitScript", () => {
  it("applies a stored dark preference", () => {
    expect(runScript({ stored: "dark", systemDark: false }).dark).toBe(true)
  })
  it("ignores an invalid stored value and follows the system", () => {
    expect(runScript({ stored: "garbage", systemDark: true }).dark).toBe(true)
    expect(runScript({ stored: "garbage", systemDark: false }).dark).toBe(false)
  })
  it("does not throw when storage is blocked and follows the system", () => {
    expect(runScript({ throws: true, systemDark: true }).dark).toBe(true)
  })
  it("lets an explicit light preference beat a dark system", () => {
    expect(runScript({ stored: "light", systemDark: true }).dark).toBe(false)
  })
})
