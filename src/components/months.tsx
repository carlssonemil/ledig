import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { MONTH_NAMES } from "@/lib/calendar-names"
import { dayOfWeek, daysInMonth, pad2 } from "@/lib/date-key"
import { dayClassName, dayLook } from "@/lib/day-labels"
import type { DayMap, MonthRange } from "@/lib/day-map"

/** Two months beside each other on a phone, up to four on a big screen. */
export const MONTHS_GRID = "grid grid-cols-2 gap-x-[18px] gap-y-6 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-7 xl:grid-cols-4"

export const monthDates = ({ year, month }: MonthRange): string[] =>
  Array.from({ length: daysInMonth(year, month + 1) }, (_, i) => `${year}-${pad2(month + 1)}-${pad2(i + 1)}`)

/** Which weekday column a date belongs in, 1 = Monday. */
const columnOf = (date: string) => ((dayOfWeek(date) + 6) % 7) + 1

/** The days of a month in seven columns. The caller draws each day. */
export function MonthDays({ range, children, className }: { range: MonthRange; children: (date: string) => ReactNode; className?: string }) {
  const [first, ...rest] = monthDates(range)
  return (
    <div className={cn("grid grid-cols-7 gap-[3px]", className)}>
      <div style={{ gridColumnStart: columnOf(first) }}>{children(first)}</div>
      {rest.map((date) => <div key={date}>{children(date)}</div>)}
    </div>
  )
}

/** The year is only written out for months outside the year in the title. */
export function MonthTitle({ range, titleYear }: { range: MonthRange; titleYear: number }) {
  return (
    <p aria-hidden className="mb-2 text-sm font-semibold tracking-[-0.02em] sm:text-[15px]">
      {MONTH_NAMES[range.month]}
      {range.year !== titleYear && <span className="font-medium text-ink-mute"> {range.year}</span>}
    </p>
  )
}

/** The year as a picture: nothing can be pressed. */
export function StaticMonths({ months, dayMap }: { months: MonthRange[]; dayMap: DayMap }) {
  return (
    <div aria-hidden className={MONTHS_GRID}>
      {months.map((range) => (
        <div key={`${range.year}-${range.month}`}>
          <MonthTitle range={range} titleYear={months[0].year} />
          <MonthDays range={range}>
            {(date) => (
              <span className={dayClassName(dayLook(dayMap[date]), { today: false, past: false, dimmed: false })}>{Number(date.slice(8))}</span>
            )}
          </MonthDays>
        </div>
      ))}
    </div>
  )
}
