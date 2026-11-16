import { renderToString as rts } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { DayInfo, DayMap } from "@/lib/day-map"
import { TooltipProvider } from "@/components/ui/tooltip"
import { buildMonths } from "@/lib/planning-utils"
import { derivePeriods, plannedByMonth } from "@/lib/planning-view"
import { MobileMonthNav } from "./mobile-month-nav"
import { MonthFocus } from "./month-focus"
import { SummaryPanel } from "./summary-panel"
import { UpcomingList } from "./upcoming-list"
import { YearOverview } from "./year-overview"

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
  const months = buildMonths(2026, "accrual", 4)

  it("MonthFocus renders month, weekdays and planned days", () => {
    const html = renderToString(
      <TooltipProvider>
        <MonthFocus year={2026} month={10} dayMap={map} todayKey="2026-11-16" selectedDate="2026-11-17" onSelectDate={noop} onClose={noop} onPrev={noop} onNext={noop} />
      </TooltipProvider>,
    )
    expect(html).toContain("November")
    expect(html).toContain("Mån")
    expect(html).toContain("mf-cell--filled")
    expect(html).toContain("mf-cell--split")
    expect(html).toContain("mf-cell--selected")
    expect(html).toContain("mf-cell--today")
  })

  it("YearOverview renders 12 months with the focused one marked", () => {
    const html = renderToString(
      <YearOverview months={months} dayMap={map} plannedByMonth={plannedByMonth(map)} todayKey="2026-11-16" focusIndex={7} onFocus={noop} rangeLabel="apr 2026 – mar 2027" onPrevYear={noop} onNextYear={noop} view="accrual" showViewToggle onViewChange={noop} year={2026} slideDir={1} onSlideComplete={noop} />,
    )
    expect(html.match(/aria-current="true"/g)).toHaveLength(1)
    expect(html).toContain("Semesterår")
    expect(html).toContain("2,5 d") // 2 full + one half day in november
  })

  it("SummaryPanel renders greeting, lede, pools and expiry", () => {
    const html = renderToString(
      <SummaryPanel remaining={2} planned={27} poolBreakdown={{ normal: 2, stored: 0, extra: 0 }} next={{ kind: "upcoming", name: "Jul", startKey: "2026-12-28", daysTo: 42 }} expiringWithin30Days="2026-12-12" />,
    )
    expect(html).toContain("två")
    expect(html).toContain("27 av 29")
    expect(html).toContain("om 42 dagar")
    expect(html).toContain("12 dec")
    expect(html).toContain('aria-valuetext="27 av 29 dagar planerade"')
  })

  it("SummaryPanel names the accrual year and shows the holiday warning", () => {
    const html = renderToString(
      <SummaryPanel remaining={3} planned={2} poolBreakdown={{ normal: 3, stored: 0, extra: 0 }} next={null} expiringWithin30Days={null} balanceLabel="Semesterår 2026/27" holidayWarning="Kunde inte hämta röda dagar för 2027." />,
    )
    expect(html).toContain("Saldot gäller semesterår 2026/27.")
    expect(html).toContain("Kunde inte hämta röda dagar för 2027.")
  })

  it("SummaryPanel handles an empty plan and negative remaining without NaN", () => {
    const empty = renderToString(<SummaryPanel remaining={0} planned={0} poolBreakdown={{ normal: 0, stored: 0, extra: 0 }} next={{ kind: "none" }} expiringWithin30Days={null} />)
    expect(empty).toContain("Inget planerat än")
    expect(empty).not.toContain("NaN")
    const over = renderToString(<SummaryPanel remaining={-2} planned={5} poolBreakdown={{ normal: -2, stored: 0, extra: 0 }} next={null} expiringWithin30Days={null} />)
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

  it("MobileMonthNav renders five pills around the focus plus the year button", () => {
    const html = renderToString(<MobileMonthNav months={months} dayMap={map} plannedByMonth={plannedByMonth(map)} todayKey="2026-11-16" focusIndex={7} onFocus={noop} rangeLabel="apr 2026 – mar 2027" onPrevYear={noop} onNextYear={noop} view="accrual" showViewToggle onViewChange={noop} />)
    expect(html).toContain("Hela året")
    expect(html.match(/aria-pressed="(true|false)"/g)).toHaveLength(7) // five month pills + the two view-toggle buttons
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(2)
    expect(html).toContain("nov")
    expect(html).toContain("Föregående år")
    expect(html).toContain("Kalenderår")
  })

  it("MobileMonthNav shows ribbons as skeleton while loading and hides the toggle for January accrual", () => {
    const html = renderToString(<MobileMonthNav months={months} dayMap={map} plannedByMonth={plannedByMonth(map)} todayKey="2026-11-16" focusIndex={7} onFocus={noop} loading rangeLabel="x" onPrevYear={noop} onNextYear={noop} view="calendar" showViewToggle={false} onViewChange={noop} />)
    expect(html).not.toContain("Kalenderår")
    expect(html).toContain("disabled")
  })
})
