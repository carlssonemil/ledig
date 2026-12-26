"use client"

import { memo, useMemo, useState, type CSSProperties } from "react"
import { Tooltip } from "@base-ui/react/tooltip"
import { arrivalStyle, MONTHS_GRID, monthDates, MonthDays, MonthTitle, type Arriving } from "@/components/months"
import { cn } from "@/lib/utils"
import { MONTH_NAMES } from "@/lib/calendar-names"
import { dayClassName, dayLabel, dayLines, dayLook } from "@/lib/day-labels"
import type { DayMap, MonthRange } from "@/lib/day-map"
import { movedByKey, useRovingDate } from "@/lib/use-roving-date"

// One tooltip for the whole year; every day only hands over its text.
const tip = Tooltip.createHandle<string[]>()

type MonthProps = {
  range: MonthRange
  titleYear: number
  dayMap: DayMap
  todayKey: string
  /** The highlighted days in this month, joined, so that only months with a change are drawn again. */
  hits: string
  arriving: Arriving | null
  /** The day that can be reached with Tab, when it's in this month. */
  tabDate: string | null
  register: (date: string, el: HTMLButtonElement | null) => void
  onFocusDate: (date: string) => void
  onPick: (date: string) => void
  onPoint: (date: string | null) => void
}

const Month = memo(function Month({ range, titleYear, dayMap, todayKey, hits, arriving, tabDate, register, onFocusDate, onPick, onPoint }: MonthProps) {
  return (
    <div role="group" aria-label={`${MONTH_NAMES[range.month]} ${range.year}`}>
      <MonthTitle range={range} titleYear={titleYear} />
      <MonthDays range={range}>
        {(date) => {
          const info = dayMap[date]
          const today = date === todayKey
          return (
            <Tooltip.Trigger
              handle={tip}
              payload={dayLines(date, info)}
              delay={350}
              ref={(el: HTMLElement | null) => register(date, el as HTMLButtonElement | null)}
              data-date={date}
              tabIndex={date === tabDate ? 0 : -1}
              aria-label={dayLabel(date, info, todayKey)}
              aria-current={today ? "date" : undefined}
              aria-haspopup="dialog"
              className={cn(dayClassName(dayLook(info), { today, past: date < todayKey }), hits.includes(date) && "day--hit", arriving?.has(date) && "day--new")}
              style={arrivalStyle(arriving, date)}
              onClick={() => onPick(date)}
              onFocus={() => onFocusDate(date)}
              onKeyUp={(e) => movedByKey(e.key) && onPoint(date)}
              onBlur={() => onPoint(null)}
              onMouseEnter={() => onPoint(date)}
              onMouseLeave={() => onPoint(null)}
            >
              {Number(date.slice(8))}
            </Tooltip.Trigger>
          )
        }}
      </MonthDays>
    </div>
  )
})

/** The twelve months. Every day can be pressed; the arrow keys move between days and Tab leaves the calendar. */
export function YearGrid({ months, dayMap, todayKey, highlight, arriving, dimmed, onPickDate, onPointDate }: {
  months: MonthRange[]
  dayMap: DayMap
  todayKey: string
  /** The days of the vacation being pointed at. All other days step back. */
  highlight: string[] | null
  /** Days that were just planned. */
  arriving: Arriving | null
  /** Another year is loading. */
  dimmed: boolean
  onPickDate: (date: string) => void
  onPointDate: (date: string | null) => void
}) {
  const visible = useMemo(() => months.flatMap(monthDates), [months])
  const { tabStop, register, onKeyDown, onFocusDate } = useRovingDate({ visible, start: todayKey })

  // Another year comes in from the side it lies on. The first one is just there.
  const first = visible[0]
  const [shown, setShown] = useState({ first, from: 0 })
  if (shown.first !== first) setShown({ first, from: first > shown.first ? 14 : -14 })

  return (
    <div
      key={first}
      role="group"
      aria-label="Kalender"
      aria-busy={dimmed}
      onKeyDown={onKeyDown}
      className={cn(MONTHS_GRID, "transition-opacity", highlight && "months--focus", dimmed && "opacity-40", shown.from !== 0 && "enter")}
      style={{ "--from-x": `${shown.from}px` } as CSSProperties}
    >
      {months.map((range) => {
        const prefix = monthDates(range)[0].slice(0, 8)
        return (
          <Month
            key={prefix}
            range={range}
            titleYear={months[0].year}
            dayMap={dayMap}
            todayKey={todayKey}
            hits={highlight?.filter((d) => d.startsWith(prefix)).join() ?? ""}
            arriving={arriving}
            tabDate={tabStop?.startsWith(prefix) ? tabStop : null}
            register={register}
            onFocusDate={onFocusDate}
            onPick={onPickDate}
            onPoint={onPointDate}
          />
        )
      })}
      <Tooltip.Root handle={tip}>
        {({ payload }) => (
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={8} className="pointer-events-none z-30">
              <Tooltip.Popup className="rounded-md bg-surface px-3 py-2 text-sm shadow-pop transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0">
                {payload?.map((line, i) => (
                  <p key={i} className={cn("first-letter:uppercase", i === 0 ? "font-semibold" : "text-ink-mute")}>{line}</p>
                ))}
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        )}
      </Tooltip.Root>
    </div>
  )
}
