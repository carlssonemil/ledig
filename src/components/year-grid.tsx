"use client"

import { memo, useCallback, useMemo, useState, type CSSProperties } from "react"
import { Tooltip } from "@base-ui/react/tooltip"
import { ChevronDown } from "lucide-react"
import { createDayTooltip, DAY_TOOLTIP_DELAY, DayTooltip } from "@/components/day-tooltip"
import { arrivalStyle, MONTHS_GRID, monthDates, MonthDays, MonthTitle, type Arriving } from "@/components/months"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useCopy } from "@/lib/copy/provider"
import { dayClassName, dayLabel, dayLines, dayLook } from "@/lib/day-labels"
import { isFree, type DayMap, type MonthRange } from "@/lib/day-map"
import { passedMonths } from "@/lib/planning-utils"
import { movedByKey, useRovingDate } from "@/lib/use-roving-date"

// One tooltip for the whole year; every day only hands over its text.
const tip = createDayTooltip()

/** The year (its first day) whose passed months were last opened on a phone, so that they still are after Back. */
let lastOpened: string | null = null

type MonthProps = {
  range: MonthRange
  titleYear: number
  dayMap: DayMap
  todayKey: string
  /** A passed month that a phone doesn't show. */
  folded: boolean
  /** The highlighted days in this month, joined, so that only months with a change are drawn again. */
  hits: string
  arriving: Arriving | null
  /** The day that can be reached with Tab, when it's in this month. */
  tabDate: string | null
  toggles: boolean
  register: (date: string, el: HTMLButtonElement | null) => void
  onFocusDate: (date: string) => void
  onPick: (date: string) => void
  onPoint: (date: string | null) => void
}

const Month = memo(function Month({ range, titleYear, dayMap, todayKey, folded, hits, arriving, tabDate, toggles, register, onFocusDate, onPick, onPoint }: MonthProps) {
  const copy = useCopy()
  return (
    <div role="group" aria-label={`${copy.months[range.month]} ${range.year}`} className={folded ? "max-sm:hidden" : undefined}>
      <MonthTitle range={range} titleYear={titleYear} />
      <MonthDays range={range}>
        {(date) => {
          const info = dayMap[date]
          const today = date === todayKey
          return (
            <Tooltip.Trigger
              handle={tip}
              payload={dayLines(copy, date, info)}
              delay={DAY_TOOLTIP_DELAY}
              ref={(el: HTMLElement | null) => register(date, el as HTMLButtonElement | null)}
              data-date={date}
              tabIndex={date === tabDate ? 0 : -1}
              aria-label={dayLabel(copy, date, info, todayKey)}
              aria-current={today ? "date" : undefined}
              aria-haspopup={toggles ? undefined : "dialog"}
              aria-pressed={toggles ? !!info?.plannedId : undefined}
              aria-disabled={(toggles && !!info && !info.plannedId && isFree(info)) || undefined}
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

/** The twelve months. A phone starts with this month and has the passed ones behind a button. Every day can be pressed; the arrow keys move between days and Tab leaves the calendar. */
export function YearGrid({ months, dayMap, todayKey, highlight, arriving, dimmed, toggles = false, onPickDate, onPointDate }: {
  months: MonthRange[]
  dayMap: DayMap
  todayKey: string
  /** The days of the vacation being pointed at. All other days step back. */
  highlight: string[] | null
  /** Days that were just planned. */
  arriving: Arriving | null
  /** Another year is loading. */
  dimmed: boolean
  /** Pressing a day plans it or takes it away at once, instead of opening a dialog. Free days can't be pressed then. */
  toggles?: boolean
  onPickDate: (date: string) => void
  onPointDate: (date: string | null) => void
}) {
  const { calendar: say, monthSpan } = useCopy()
  const visible = useMemo(() => months.flatMap(monthDates), [months])
  const first = visible[0]

  const passed = passedMonths(months, todayKey)
  const [opened, setOpened] = useState(lastOpened)
  const folded = passed > 0 && opened !== first
  const open = useCallback((year: string | null) => {
    lastOpened = year
    setOpened(year)
  }, [])

  const { tabStop, register, onKeyDown, onFocusDate: setTabStop } = useRovingDate({ visible, start: todayKey, onLeave: () => open(first) })
  // The day that Tab reaches is never in a hidden month, also when a wide screen becomes narrow.
  const onFocusDate = useCallback(
    (date: string) => {
      setTabStop(date)
      if (passed > 0 && date.slice(0, 7) < todayKey.slice(0, 7)) open(first)
    },
    [setTabStop, passed, todayKey, open, first],
  )

  // Another year comes in from the side it lies on. The first one arrives with the page.
  const [shown, setShown] = useState({ first, from: 0 })
  if (shown.first !== first) setShown({ first, from: first > shown.first ? 14 : -14 })

  return (
    <div
      key={first}
      role="group"
      aria-label={say.label}
      aria-busy={dimmed}
      onKeyDown={onKeyDown}
      className={cn(MONTHS_GRID, "transition-opacity", highlight && "months--focus", dimmed && "opacity-40", shown.from === 0 ? "months--first" : "enter")}
      style={{ "--from-x": `${shown.from}px` } as CSSProperties}
    >
      {passed > 0 && (
        <Button
          variant="soft"
          className="h-12 justify-between px-4 sm:hidden"
          onClick={() => {
            open(folded ? first : null)
            setTabStop(todayKey)
          }}
        >
          {folded ? say.show : say.hide} {monthSpan(months.slice(0, passed))}
          <ChevronDown aria-hidden className={cn("text-ink-mute", !folded && "rotate-180")} />
        </Button>
      )}
      {months.map((range, i) => {
        const prefix = monthDates(range)[0].slice(0, 8)
        return (
          <Month
            key={prefix}
            range={range}
            titleYear={months[0].year}
            dayMap={dayMap}
            todayKey={todayKey}
            folded={folded && i < passed}
            hits={highlight?.filter((d) => d.startsWith(prefix)).join() ?? ""}
            arriving={arriving}
            tabDate={tabStop?.startsWith(prefix) ? tabStop : null}
            toggles={toggles}
            register={register}
            onFocusDate={onFocusDate}
            onPick={onPickDate}
            onPoint={onPointDate}
          />
        )
      })}
      <DayTooltip handle={tip} />
    </div>
  )
}
