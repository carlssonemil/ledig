import type { CSSProperties, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { useCopy } from "@/lib/copy/provider"
import { dayOfWeek, daysInMonth, pad2 } from "@/lib/date-key"
import type { MonthRange } from "@/lib/day-map"

/** One month per row on a phone, up to four on a big screen. `months` makes the days bigger on a phone (globals.css). */
export const MONTHS_GRID = "months grid grid-cols-1 gap-y-[30px] sm:grid-cols-3 sm:gap-x-8 sm:gap-y-7 xl:grid-cols-4"

export const monthDates = ({ year, month }: MonthRange): string[] =>
  Array.from({ length: daysInMonth(year, month + 1) }, (_, i) => `${year}-${pad2(month + 1)}-${pad2(i + 1)}`)

/** Which weekday column a date belongs in, 1 = Monday. */
export const columnOf = (date: string) => ((dayOfWeek(date) + 6) % 7) + 1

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

/** Days that appear one after another, and when, in ms. They need the class `day--new` and this style, and what follows them the class `settle`. */
export type Arriving = ReadonlyMap<string, number>
export const arrivalStyle = (arriving: Arriving | null | undefined, date: string): CSSProperties | undefined =>
  arriving?.has(date) ? ({ "--delay": `${arriving.get(date)}ms` } as CSSProperties) : undefined

/** The year is only written out for months outside the year in the title. */
export function MonthTitle({ range, titleYear }: { range: MonthRange; titleYear: number }) {
  const { months } = useCopy()
  return (
    <p aria-hidden className="month-title mb-2 text-lg font-semibold tracking-[-0.035em] sm:text-[15px] sm:tracking-[-0.02em]">
      {months[range.month]}
      {range.year !== titleYear && <span className="font-medium text-ink-mute"> {range.year}</span>}
    </p>
  )
}
