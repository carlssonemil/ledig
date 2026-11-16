"use client"

import { memo } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"
import { MONTH_NAMES } from "@/lib/calendar-names"
import { pad2 } from "@/lib/date-key"
import { cellClassName, cellStyle, cellVisual } from "@/lib/day-labels"
import type { DayInfo, DayMap, MonthRange } from "@/lib/day-map"
import { formatDays, monthKey } from "@/lib/planning-view"
import type { ViewMode } from "@/lib/year-window"
import { ViewToggle } from "./view-toggle"
import { YearNav } from "./year-nav"

export interface YearOverviewProps {
  months: MonthRange[]
  dayMap: DayMap
  /** Planned days per "YYYY-MM" (see plannedByMonth). */
  plannedByMonth: Record<string, number>
  todayKey: string
  focusIndex: number
  onFocus: (index: number) => void
  rangeLabel: string
  onPrevYear: () => void
  onNextYear: () => void
  view: ViewMode
  showViewToggle: boolean
  onViewChange: (view: ViewMode) => void
  loading?: boolean
  /** Window year; changing it slides the mini-month grid (the header and arrows stay put). */
  year: number
  slideDir: 1 | -1
  /** Fires when the grid's enter animation for a new year has finished. */
  onSlideComplete: () => void
}

interface MiniMonthProps {
  range: MonthRange
  index: number
  dayMap: DayMap
  planned: number
  todayKey: string
  focused: boolean
  loading?: boolean
  onFocus: (index: number) => void
}

/** The day infos of one month, in order (undefined where the map has no entry). */
function monthInfos(dayMap: DayMap, { year, month }: MonthRange): Array<DayInfo | undefined> {
  const days = new Date(year, month + 1, 0).getDate()
  return Array.from({ length: days }, (_, i) => dayMap[`${year}-${pad2(month + 1)}-${pad2(i + 1)}`])
}

/** Re-render a month only when something it shows changed, not on every edit elsewhere in the year. */
function sameMiniMonth(a: MiniMonthProps, b: MiniMonthProps) {
  if (a.range.year !== b.range.year || a.range.month !== b.range.month) return false
  if (a.index !== b.index || a.planned !== b.planned || a.todayKey !== b.todayKey) return false
  if (a.focused !== b.focused || a.loading !== b.loading || a.onFocus !== b.onFocus) return false
  if (a.dayMap === b.dayMap) return true
  const before = monthInfos(a.dayMap, a.range)
  const after = monthInfos(b.dayMap, b.range)
  return before.every((info, i) => info === after[i])
}

const MiniMonth = memo(function MiniMonth({ range, index, dayMap, planned, todayKey, focused, loading, onFocus }: MiniMonthProps) {
  const { year, month } = range
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const offset = (new Date(year, month, 1).getDay() + 6) % 7

  return (
    <button
      type="button"
      onClick={() => onFocus(index)}
      aria-current={focused ? "true" : undefined}
      aria-label={`${MONTH_NAMES[month]} ${year}${planned ? `, ${formatDays(planned)} planerade dagar` : ""}`}
      className={cn(
        "cursor-pointer rounded-xl p-2 text-left outline-none transition-colors hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-ring",
        focused && "bg-ink/5 ring-[1.5px] ring-ink ring-inset",
      )}
    >
      <span className="mb-1.5 flex items-baseline justify-between font-serif text-[14px] font-medium tracking-[-0.01em] text-ink">
        {MONTH_NAMES[month]}
        {!loading && planned > 0 && (
          <small className="font-sans text-[10.5px] font-medium tracking-normal text-ink-mute">{formatDays(planned)} d</small>
        )}
      </span>
      <span className="grid grid-cols-7 gap-0.5" aria-hidden="true">
        {Array.from({ length: offset }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const date = `${year}-${pad2(month + 1)}-${pad2(i + 1)}`
          if (loading) return <span key={date} className="mini-cell animate-pulse !bg-hairline" />
          const visual = cellVisual(dayMap[date])
          return (
            <span
              key={date}
              className={cellClassName("mini-cell", visual, { today: date === todayKey, past: date < todayKey })}
              style={cellStyle(visual)}
            />
          )
        })}
      </span>
    </button>
  )
}, sameMiniMonth)

export function YearOverview({
  months,
  dayMap,
  plannedByMonth,
  todayKey,
  focusIndex,
  onFocus,
  rangeLabel,
  onPrevYear,
  onNextYear,
  view,
  showViewToggle,
  onViewChange,
  loading,
  year,
  slideDir,
  onSlideComplete,
}: YearOverviewProps) {
  const reduceMotion = useReducedMotion()
  return (
    <div>
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[11.5px] font-medium tracking-[0.07em] text-ink-mute uppercase">Hela året</h2>
          <YearNav rangeLabel={rangeLabel} onPrev={onPrevYear} onNext={onNextYear} disabled={loading} />
        </div>
        {showViewToggle && <ViewToggle view={view} onViewChange={onViewChange} disabled={loading} />}
      </div>

      <div className="relative -mx-2 overflow-hidden">
        <AnimatePresence mode="popLayout" custom={slideDir} initial={false}>
          <motion.div
            key={year}
            custom={slideDir}
            variants={{
              enter: (dir: number) => ({ x: dir > 0 ? "100%" : "-100%", opacity: 0 }),
              center: { x: 0, opacity: 1 },
              exit: (dir: number) => ({ x: dir > 0 ? "-100%" : "100%", opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: reduceMotion ? 0.01 : 0.22, ease: [0.4, 0, 0.2, 1] }}
            onAnimationComplete={(definition) => {
              if (definition === "center") onSlideComplete()
            }}
            className="grid grid-cols-2 gap-x-1.5 gap-y-1"
          >
            {months.map((range, i) => (
              <MiniMonth
                key={`${range.year}-${range.month}`}
                range={range}
                index={i}
                dayMap={dayMap}
                planned={plannedByMonth[monthKey(range.year, range.month)] ?? 0}
                todayKey={todayKey}
                focused={i === focusIndex}
                loading={loading}
                onFocus={onFocus}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
