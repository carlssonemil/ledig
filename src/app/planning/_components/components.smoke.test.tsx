import { renderToString as rts } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { DayInfo, DayMap } from "@/lib/day-map"
import { TooltipProvider } from "@/components/ui/tooltip"
import { buildMonths } from "@/lib/planning-utils"
import { derivePeriods, plannedByMonth } from "@/lib/planning-view"
import { SummaryPanel } from "./summary-panel"
import { UpcomingList } from "./upcoming-list"
import { YearGrid } from "./year-grid"
import { YearTimeline } from "./year-timeline"
import { YearToolbar } from "./year-toolbar"

const noop = () => {}
/** React inserts <!-- --> between adjacent text nodes; drop them so text assertions read naturally. */
const renderToString = (el: Parameters<typeof rts>[0]) => rts(el).replaceAll("<!-- -->", "")

function dayMap(): DayMap {
  const map: DayMap = {}
  for (let d = 1; d <= 30; d++) {
    const date = `2026-11-${String(d).padStart(2, "0")}`
    const wd = new Date(date + "T00:00:00").getDay()
    const base: DayInfo = { state: wd === 0 || wd === 6 ? "weekend" : "default" }
    map[date] = base
  }
  map["2026-11-17"] = { state: "normal", plannedId: "a", plannedPoolType: "normal", plannedLabel: "Höstlov", plannedIsHalfDay: false }
  map["2026-11-18"] = { state: "normal", plannedId: "b", plannedPoolType: "normal", plannedLabel: "Höstlov", plannedIsHalfDay: false }
  map["2026-11-20"] = { state: "normal", plannedId: "c", plannedPoolType: "normal", plannedLabel: null, plannedIsHalfDay: true }
  return map
}

describe("planning components render", () => {
  const map = dayMap()
  const tl = { periods: derivePeriods(map), months: buildMonths(2026, "calendar", 1), todayKey: "2026-11-16" }

  it("SummaryPanel renders greeting, lede and timeline", () => {
    const html = renderToString(
      <SummaryPanel {...tl} remaining={2} planned={27} poolBreakdown={{ normal: 2, stored: 0, extra: 0 }} next={{ kind: "upcoming", name: "Jul", startKey: "2026-12-28", daysTo: 42 }} expiries={[]} />,
    )
    expect(html).toContain("två")
    expect(html).toContain("27 av 29")
    expect(html).toContain("om 42 dagar")
    expect(html).not.toContain("Dagar kvar per pool") // the pool pills are gone
    expect(html).not.toContain("Saldot gäller")
    expect(html).toContain("Idag") // the timeline's marker: today is inside the window
    expect(html).toContain("data-period") // the break is drawn (its name is hidden: it sits under the Idag marker)
    expect(html).not.toContain("aria-valuetext") // the progress bar is gone
  })

  it("SummaryPanel shows the holiday warning", () => {
    const html = renderToString(
      <SummaryPanel {...tl} remaining={3} planned={2} poolBreakdown={{ normal: 3, stored: 0, extra: 0 }} next={null} expiries={[]} holidayWarning="Kunde inte hämta röda dagar för 2027." />,
    )
    expect(html).toContain("Kunde inte hämta röda dagar för 2027.")
  })

  describe("SummaryPanel expiry flags", () => {
    const base = { ...tl, remaining: 2, planned: 3, next: null, holidayWarning: null }
    const stored = [{ pool: "stored" as const, date: "2026-12-12" }]

    it("draws a flag and a screen-reader copy for stored days that expire inside the window", () => {
      const html = renderToString(<SummaryPanel {...base} poolBreakdown={{ normal: 0, stored: 2, extra: 0 }} expiries={stored} />)
      expect(html).toContain("Sparade dagar utgår 12 dec")
      expect(html).toContain("sr-only")
      expect(html).toContain("data-pool-swatch=\"stored\"")
    })

    it("hides the flag once the live balance for that pool is used up", () => {
      const html = renderToString(<SummaryPanel {...base} poolBreakdown={{ normal: 2, stored: 0, extra: 0 }} expiries={stored} />)
      expect(html).not.toContain("utgår")
    })

    it("hides the flag when the date is outside the viewed window", () => {
      const html = renderToString(
        <SummaryPanel {...base} poolBreakdown={{ normal: 0, stored: 2, extra: 0 }} expiries={[{ pool: "stored", date: "2027-03-31" }]} />,
      )
      expect(html).not.toContain("utgår")
    })

    it("labels extra days as Extra", () => {
      const html = renderToString(<SummaryPanel {...base} poolBreakdown={{ normal: 0, stored: 0, extra: 1 }} expiries={[{ pool: "extra", date: "2026-12-12" }]} />)
      expect(html).toContain("Extra dagar utgår 12 dec")
    })
  })

  it("SummaryPanel handles an empty plan and negative remaining without NaN", () => {
    const empty = renderToString(<SummaryPanel {...tl} periods={[]} remaining={0} planned={0} poolBreakdown={{ normal: 0, stored: 0, extra: 0 }} next={{ kind: "none" }} expiries={[]} />)
    expect(empty).toContain("Inget planerat än")
    expect(empty).not.toContain("NaN")
    const over = renderToString(<SummaryPanel {...tl} remaining={-2} planned={5} poolBreakdown={{ normal: -2, stored: 0, extra: 0 }} next={null} expiries={[]} />)
    expect(over).toContain("dagar för mycket")
    expect(over).not.toContain("NaN")
  })

  it("UpcomingList lists upcoming periods and an empty state", () => {
    const periods = derivePeriods(map)
    const html = renderToString(<UpcomingList periods={periods} todayKey="2026-11-16" mode="upcoming" />)
    expect(html).toContain("Framöver")
    expect(html).toContain("Höstlov")
    const none = renderToString(<UpcomingList periods={[]} todayKey="2026-11-16" mode="all" />)
    expect(none).toContain("Inget planerat det här året.")
  })
})

describe("YearGrid", () => {
  const months = buildMonths(2026, "calendar", 1)
  const base = dayMap()
  const withSaturdayPlan: DayMap = {
    ...base,
    "2026-11-21": { state: "normal", plannedId: "w", plannedPoolType: "normal", plannedLabel: null, plannedIsHalfDay: false },
  }
  const grid = (props: Partial<Parameters<typeof YearGrid>[0]> = {}) =>
    renderToString(
      <TooltipProvider>
        <YearGrid months={months} dayMap={withSaturdayPlan} plannedByMonth={plannedByMonth(withSaturdayPlan)} todayKey="2026-11-18" selectedDate={null} onSelectDate={noop} onClose={noop} year={2026} slideDir={1} onSlideComplete={noop} {...props} />
      </TooltipProvider>,
    )

  it("renders 12 months with Swedish names, weekday initials and planned counts", () => {
    const html = grid()
    for (const name of ["Januari", "Februari", "Juli", "November", "December"]) expect(html).toContain(name)
    expect(html.match(/role="group"/g)).toHaveLength(12)
    expect(html).toContain("3,5 d") // 2 full + half + the Saturday plan in november
    expect(html).toContain("year-grid")
  })

  it("makes every plannable day a labelled button and leaves plain weekend days out", () => {
    const html = grid()
    expect(html).toContain('aria-label="tis 17 november, Normal, Höstlov"')
    expect(html).toContain('aria-label="ons 18 november, Normal, Höstlov, idag"')
    expect(html).toContain('data-date="2026-11-21"') // planned Saturday stays a button
    expect(html).not.toContain('data-date="2026-11-22"') // plain Sunday is not
    expect(html).not.toMatch(/>\s*\d{1,2}\s*<\/button>/) // no digits in the cells
  })

  it("has exactly one tab stop: today, else the first plannable day", () => {
    const today = grid()
    expect(today.match(/tabindex="0"/g)).toHaveLength(1)
    expect(today.match(/<button[^>]*tabindex="0"[^>]*>/)?.[0]).toContain('data-date="2026-11-18"')
    const otherYear = grid({ todayKey: "2027-06-01" })
    expect(otherYear.match(/tabindex="0"/g)).toHaveLength(1)
    expect(otherYear.match(/<button[^>]*tabindex="0"[^>]*>/)?.[0]).toContain('data-date="2026-01-01"')
  })

  it("marks only the selected day as expanded", () => {
    const html = grid({ selectedDate: "2026-11-17" })
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1)
    expect(html).toContain("mini-cell--selected")
  })

  it("renders skeleton cells and no buttons while loading", () => {
    const html = grid({ loading: true })
    expect(html).not.toContain("<button")
    expect(html).toContain("animate-pulse")
  })
})

describe("YearToolbar", () => {
  const props = { rangeLabel: "jan 2026 – dec 2026", onPrevYear: noop, onNextYear: noop, onViewChange: noop }
  it("shows the view toggle only when asked and always the year arrows", () => {
    const withToggle = renderToString(<YearToolbar {...props} view="calendar" showViewToggle />)
    expect(withToggle).toContain("Kalenderår")
    expect(withToggle).toContain("Föregående år")
    expect(withToggle).toContain("jan 2026 – dec 2026")
    const without = renderToString(<YearToolbar {...props} view="calendar" showViewToggle={false} />)
    expect(without).not.toContain("Kalenderår")
    expect(without).toContain("Nästa år")
  })
})

describe("YearTimeline", () => {
  const calendar = buildMonths(2026, "calendar", 1)
  const period = (start: string, end: string, name: string) => ({ id: start, name, start, end, days: 5, pool: "normal" as const, dates: [start, end] })

  it("draws only the empty axis and month marks without periods", () => {
    const html = renderToString(<YearTimeline periods={[]} months={calendar} todayKey="2026-11-16" />)
    expect(html).not.toContain("NaN")
    expect(html).not.toContain("data-period")
    for (const abbr of ["jan", "jul", "dec"]) expect(html).toContain(abbr)
  })

  it("omits the Idag marker when today is outside the window", () => {
    const html = renderToString(<YearTimeline periods={[period("2026-07-06", "2026-07-10", "Sommar")]} months={calendar} todayKey="2027-06-01" />)
    expect(html).not.toContain("Idag")
    expect(html).toContain("Sommar")
  })

  it("renders one clipped segment for a period crossing the window end", () => {
    const html = renderToString(<YearTimeline periods={[period("2026-12-28", "2027-01-03", "Jul")]} months={calendar} todayKey="2026-11-16" />)
    expect(html.match(/data-period=/g)).toHaveLength(1)
    expect(html).not.toContain("NaN")
  })
})
