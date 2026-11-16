"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { MONTH_ABBR, MONTH_NAMES } from "@/lib/calendar-names"
import { pad2 } from "@/lib/date-key"
import { cellClassName, cellStyle, cellVisual } from "@/lib/day-labels"
import type { DayMap, MonthRange } from "@/lib/day-map"
import { formatDays, monthKey, pillRange } from "@/lib/planning-view"
import type { ViewMode } from "@/lib/year-window"
import { ViewToggle } from "./view-toggle"
import { YearNav } from "./year-nav"

export interface MobileMonthNavProps {
  months: MonthRange[]
  dayMap: DayMap
  /** Planned days per "YYYY-MM" (see plannedByMonth). */
  plannedByMonth: Record<string, number>
  todayKey: string
  focusIndex: number
  onFocus: (index: number) => void
  loading?: boolean
  /** Year navigation and view switch, shown above the month pills (the left pane does this on desktop). */
  rangeLabel: string
  onPrevYear: () => void
  onNextYear: () => void
  view: ViewMode
  showViewToggle: boolean
  onViewChange: (view: ViewMode) => void
}

function Ribbon({ range, dayMap, todayKey, loading }: { range: MonthRange; dayMap: DayMap; todayKey: string; loading?: boolean }) {
  const last = new Date(range.year, range.month + 1, 0).getDate()
  return (
    <span className="grid grid-cols-[repeat(31,minmax(0,1fr))] gap-px" aria-hidden="true">
      {Array.from({ length: 31 }, (_, i) => {
        if (i >= last) return <span key={i} />
        const date = `${range.year}-${pad2(range.month + 1)}-${pad2(i + 1)}`
        if (loading) return <span key={date} className="mini-cell animate-pulse !aspect-[1/2.2] !rounded-[1.5px] !bg-hairline" />
        const visual = cellVisual(dayMap[date])
        return (
          <span
            key={date}
            className={cn(cellClassName("mini-cell", visual, { today: date === todayKey, past: date < todayKey }), "!aspect-[1/2.2] !rounded-[1.5px]")}
            style={cellStyle(visual)}
          />
        )
      })}
    </span>
  )
}

/** Mobile replacement for the left overview pane: five month pills + a "Hela året" sheet. */
export function MobileMonthNav({
  months,
  dayMap,
  plannedByMonth,
  todayKey,
  focusIndex,
  onFocus,
  loading,
  rangeLabel,
  onPrevYear,
  onNextYear,
  view,
  showViewToggle,
  onViewChange,
}: MobileMonthNavProps) {
  const [sheetOpen, setSheetOpen] = useState(false)

  return (
    <div className="order-2 lg:hidden">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <YearNav rangeLabel={rangeLabel} onPrev={onPrevYear} onNext={onNextYear} disabled={loading} />
        {showViewToggle && <ViewToggle view={view} onViewChange={onViewChange} disabled={loading} />}
      </div>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Välj månad">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="flex-none cursor-pointer rounded-pill border border-ink px-3 py-1.5 text-[12.5px] font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Hela året
        </button>
        {pillRange(focusIndex).map((i) => {
          const range = months[i]
          const planned = plannedByMonth[monthKey(range.year, range.month)] ?? 0
          const focused = i === focusIndex
          return (
            <button
              key={`${range.year}-${range.month}`}
              type="button"
              onClick={() => onFocus(i)}
              aria-pressed={focused}
              className={cn(
                "flex flex-none cursor-pointer items-center gap-1.5 rounded-pill border px-3 py-1.5 text-[12.5px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                focused ? "border-ink bg-ink text-bg" : "border-hairline text-ink",
              )}
            >
              {MONTH_ABBR[range.month]}
              {!loading && planned > 0 && (
                <small className={cn("font-serif text-[11px] font-normal italic", focused ? "opacity-70" : "text-ink-mute")}>
                  {formatDays(planned)}
                </small>
              )}
            </button>
          )
        })}
      </div>

      <Drawer open={sheetOpen} onOpenChange={setSheetOpen}>
        <DrawerContent className="px-4 pt-2 pb-6">
          <DrawerTitle className="mb-2 px-1 text-[11.5px] font-medium tracking-[0.07em] text-ink-mute uppercase">
            Hela året
          </DrawerTitle>
          <ul className="flex flex-col">
            {months.map((range, i) => {
              const planned = plannedByMonth[monthKey(range.year, range.month)] ?? 0
              return (
                <li key={`${range.year}-${range.month}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onFocus(i)
                      setSheetOpen(false)
                    }}
                    aria-current={i === focusIndex ? "true" : undefined}
                    className={cn(
                      "grid w-full cursor-pointer grid-cols-[88px_1fr_28px] items-center gap-2 rounded-xl px-2.5 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      i === focusIndex && "bg-ink/5 ring-[1.5px] ring-ink ring-inset",
                    )}
                  >
                    <span className="font-serif text-[15px] font-medium text-ink">{MONTH_NAMES[range.month]}</span>
                    <Ribbon range={range} dayMap={dayMap} todayKey={todayKey} loading={loading} />
                    <span className="text-right font-serif text-[12px] text-ink-mute italic">
                      {!loading && planned > 0 ? formatDays(planned) : "–"}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </DrawerContent>
      </Drawer>
    </div>
  )
}
