import type { ComponentProps } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { eachDay, dayOfWeek } from "@/lib/date-key"
import type { DayMap } from "@/lib/day-map"

vi.mock("@/lib/auth/client", () => ({ authClient: {} }))
vi.mock("@/actions/account", () => ({}))
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }))

import { initials } from "./account-menu"
import { CalendarBar, viewChoices } from "./calendar-bar"
import { pressDay } from "./date-picker"
import { YearGrid } from "@/components/year-grid"
import { BatchFields } from "@/components/settings-fields/batch-fields"
import type { SettingsInput } from "@/lib/settings-check"
import { CopyProvider } from "@/lib/copy/provider"
import { sv } from "@/lib/copy/sv"
import { draftFrom } from "@/lib/settings-draft"
import { SavedLine } from "./saved-line"
import { YearBanner } from "./year-banner"

const nothing = () => {}
const plain = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()

const dayMap: DayMap = Object.fromEntries(
  eachDay("2027-01-01", "2027-12-31").map((date) => {
    const base = [0, 6].includes(dayOfWeek(date)) ? "weekend" : "default"
    return [date, { state: base, baseState: base, ruleState: base }]
  }),
) as DayMap

describe("YearGrid", () => {
  const grid = (o: Partial<ComponentProps<typeof YearGrid>> = {}) =>
    renderToStaticMarkup(
      <YearGrid months={Array.from({ length: 12 }, (_, month) => ({ year: 2027, month }))} dayMap={dayMap} todayKey="2027-03-10" highlight={null} arriving={null} dimmed={false} onPickDate={nothing} onPointDate={nothing} {...o} />,
    )
  const cell = (html: string, date: string) => html.match(new RegExp(`<button[^>]*data-date="${date}"[^>]*>`))?.[0] ?? ""

  it("every day is a button, weekends too", () => {
    expect(grid().match(/<button[^>]*data-date=/g)).toHaveLength(365)
    expect(cell(grid(), "2027-03-13")).not.toBe("")
  })
  it("days that are pressed on and off say so, and free ones can't be", () => {
    expect(cell(grid(), "2027-03-10")).toContain('aria-haspopup="dialog"')
    const html = grid({ toggles: true })
    expect(html).not.toContain("aria-haspopup")
    expect(cell(html, "2027-03-10")).toContain('aria-pressed="false"')
    expect(cell(html, "2027-03-13")).toContain('aria-disabled="true"')
  })
  it("one day can be reached with Tab: today", () => {
    const html = grid()
    expect(html.match(/tabindex="0"[^>]*data-date|data-date="[^"]*"[^>]*tabindex="0"/g)).toHaveLength(1)
    expect(cell(html, "2027-03-10")).toContain('tabindex="0"')
    expect(cell(html, "2027-03-10")).toContain('aria-current="date"')
  })
  it("a phone starts with this month: the passed ones are behind a button, when today is in the year", () => {
    const html = grid()
    expect(plain(html)).toContain("Visa januari–februari")
    expect(html.match(/role="group" aria-label="[^"]*" class="max-sm:hidden"/g)).toHaveLength(2)
    for (const todayKey of ["2027-01-31", "2026-12-31", "2028-01-01", ""]) expect(grid({ todayKey })).not.toMatch(/Visa|max-sm:hidden/)
  })
  it("marks the days of the vacation being pointed at", () => {
    const html = grid({ highlight: ["2027-07-12", "2027-07-13"] })
    expect(html.match(/day--hit/g)).toHaveLength(2)
    expect(html).toContain("months--focus")
  })
  it("newly planned days wait for their turn, and nothing moves otherwise", () => {
    const html = grid({ arriving: new Map([["2027-07-12", 120], ["2027-07-13", 165]]) })
    expect(html.match(/day--new/g)).toHaveLength(2)
    expect(cell(html, "2027-07-13")).toContain("--delay:165ms")
    expect(grid()).not.toMatch(/day--new|--delay|\benter\b/)
  })
})

describe("CalendarBar", () => {
  const bar = (o: Partial<ComponentProps<typeof CalendarBar>> = {}) =>
    plain(renderToStaticMarkup(
      <CalendarBar title="2027" year={2027} view="accrual" accrual={{ month: 4, day: 1 }} todayKey="2027-05-10" balance={{ normal: 5, stored: 0, extra: 0 }} balanceWindow={{ start: "2026-04-01", end: "2027-03-31" }} usedKinds={[]} eves halfDays={false} onStep={nothing} onView={nothing} onList={nothing} {...o} />,
    ))
  it("the year is a menu only when the vacation year isn't the calendar year", () => {
    const html = (accrual: { month: number; day: number }) =>
      renderToStaticMarkup(
        <CalendarBar title="2027" year={2027} view="calendar" accrual={accrual} todayKey="2027-05-10" balance={{ normal: 5, stored: 0, extra: 0 }} balanceWindow={{ start: "2026-04-01", end: "2027-03-31" }} usedKinds={[]} eves halfDays={false} onStep={nothing} onView={nothing} onList={nothing} />,
      )
    expect(html({ month: 4, day: 1 })).toContain('aria-haspopup="menu"')
    expect(html({ month: 1, day: 1 })).not.toContain('aria-haspopup="menu"')
  })
  it("the menu says which months you get, also when switching moves to another year to keep today", () => {
    const april = { month: 4, day: 1 }
    expect(viewChoices(sv, 2027, "calendar", april, "2027-02-10").map((c) => c.span)).toEqual(["april 2026 till mars 2027", "januari till december 2027"])
    expect(viewChoices(sv, 2027, "calendar", april, "2029-02-10").map((c) => c.span)).toEqual(["april 2027 till mars 2028", "januari till december 2027"])
  })
  it("says which vacation year the normal days belong to only in the calendar view", () => {
    expect(bar({ view: "calendar" })).toContain("Vanliga dagar gäller semesteråret 1 april 2026 till 31 mars 2027.")
    expect(bar()).not.toContain("gäller semesteråret")
  })
  it("the legend has no days left for a vacation year that is over, whichever view is on", () => {
    expect(bar({ balanceWindow: { start: "2027-04-01", end: "2028-03-31" } })).toContain("5 vanliga kvar")
    const past = bar({ view: "calendar", balance: { normal: 5, stored: 2, extra: 0 }, usedKinds: ["extra"] })
    expect(past).not.toContain("kvar")
    expect(past).toContain("Vanlig Extra")
    expect(past).not.toContain("Sparad")
  })
})

describe("YearBanner", () => {
  it("has one sentence or two", () => {
    const banner = (title: string, detail: string | null) => plain(renderToStaticMarkup(<YearBanner title={title} detail={detail} account={null} onPlan={nothing} />))
    expect(banner("Du har 9,5 dagar kvar.", null)).toBe("Ledig Du har 9,5 dagar kvar. Planera semester")
    expect(banner("Du har 1 dag kvar.", "Den gäller till 31 december.")).toBe("Ledig Du har 1 dag kvar. Den gäller till 31 december. Planera semester")
    expect(plain(renderToStaticMarkup(<YearBanner title="Du har 7 dagar kvar." detail={null} account={null} onPlan={nothing} onSave={nothing} />))).toBe("Ledig Du har 7 dagar kvar. Planera semester Spara dagar")
  })
  it("the logo, on its yellow tile, and the account are above the yellow box", () => {
    const html = renderToStaticMarkup(<YearBanner title="Du har 4 dagar kvar." detail={null} account={<i>konto</i>} onPlan={nothing} />)
    const [above, box] = html.split("bg-banner ")
    expect(above).toContain("bg-primary")
    expect(plain(above)).toMatch(/^Ledig konto/)
    expect(box).toContain("Du har 4 dagar kvar.")
    expect(html.match(/<header/g)).toHaveLength(1)
  })
})

describe("pressDay", () => {
  it("first press, then last day, then over again", () => {
    expect(pressDay(null, "2027-07-12")).toEqual({ from: "2027-07-12", to: null })
    expect(pressDay({ from: "2027-07-12", to: null }, "2027-07-16")).toEqual({ from: "2027-07-12", to: "2027-07-16" })
    expect(pressDay({ from: "2027-07-12", to: "2027-07-16" }, "2027-08-02")).toEqual({ from: "2027-08-02", to: null })
  })
  it("the days can be pressed in either order", () => {
    expect(pressDay({ from: "2027-07-12", to: null }, "2027-07-05")).toEqual({ from: "2027-07-05", to: "2027-07-12" })
  })
  it("the same day again clears it", () => {
    expect(pressDay({ from: "2027-07-12", to: null }, "2027-07-12")).toBeNull()
  })
})

describe("initials", () => {
  it("uses the first and last name, or else the email", () => {
    expect(initials("Elin Ceder", "x@y.se")).toBe("EC")
    expect(initials("anna maria berg", "x@y.se")).toBe("AB")
    expect(initials("Elin", "x@y.se")).toBe("E")
    expect(initials("  ", "kim@y.se")).toBe("K")
    expect(initials("", "")).toBe("?")
  })
})

describe("SavedLine", () => {
  const line = (kind: "to-next" | "from-last" | "ask", days = 5) =>
    plain(renderToStaticMarkup(<SavedLine line={kind === "ask" ? { year: 2026, days, kind, planned: 0 } : { year: 2026, days, kind }} title={String} onChange={nothing} onAnswer={async () => {}} />))
  it("tells what happens to leftover days, or asks", () => {
    expect(line("to-next")).toBe("5 dagar från 2026 sparas till 2027. Ändra")
    expect(line("from-last", 1)).toBe("1 dag från 2026 är sparad. Ändra")
    expect(line("ask")).toBe("Har du redan lagt in dagarna från 2026? Ja Nej, spara 5")
  })
})

describe("BatchFields", () => {
  const normal = { id: "n", poolType: "normal" as const, label: null, total: 25, annual: [], accrualDate: "2026-01-01", expiryDate: null }
  const saved = { id: "year:2026", poolType: "stored" as const, label: "Från 2026", total: 5, accrualDate: "2027-01-01", expiryDate: "2031-12-31", savedFrom: 2026, followsYear: true }
  const planned = eachDay("2026-06-01", "2026-06-18").map((date) => ({ id: date, date, label: null, poolId: "n", poolType: "normal" as const }))
  const settings = { annualDays: 25, accrualMonth: 1, accrualDay: 1, workingDays: [1], halfDayRule: "none" as const, evesAreFullDaysOff: true, autoSave: true, autoSaveLimit: null }
  const fields = (o: Partial<SettingsInput> = {}, autoSave = true, language: "sv" | "en" = "sv") => {
    const current = { pools: [normal, saved], planned }
    const draft = { ...draftFrom(settings, current.pools, planned, "2026-12-26"), ...o }
    return plain(renderToStaticMarkup(
      <CopyProvider language={language}><BatchFields title="Sparade" autoSave={autoSave} draft={draft} onChange={nothing} current={current} todayKey="2026-12-26" /></CopyProvider>,
    ))
  }
  it("in English the automatic name is too, though it's saved in Swedish", () => {
    expect(fields({}, true, "en")).toContain("From 2026 5 days, saved automatically")
  })
  it("has the switch, the limit and what is saved", () => {
    expect(fields()).toContain("Högst per år Semesterlagen tillåter dagar utöver 20. Ditt avtal kan säga något annat. − 5 +")
    expect(fields()).toContain("Från 2026 5 dagar, sparas automatiskt")
    expect(fields({ autoSaveLimit: 7 })).toContain("Från 2026 7 dagar, sparas automatiskt")
  })
  it("turned off, the limit and the days that would have been saved are gone", () => {
    const off = fields({ autoSave: false })
    expect(off).toContain("Spara dagar automatiskt")
    expect(off).not.toMatch(/Högst per år|Från 2026/)
  })
  it("setup has no such questions", () => expect(fields({}, false)).not.toContain("automatiskt Vanliga"))
})
