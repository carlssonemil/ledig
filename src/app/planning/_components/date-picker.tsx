"use client"

import { Tooltip } from "@base-ui/react/tooltip"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useMemo, useState } from "react"
import { createDayTooltip, DAY_TOOLTIP_DELAY, DayTooltip } from "@/components/day-tooltip"
import { monthDates, MonthDays } from "@/components/months"
import { Button } from "@/components/ui/button"
import { MONTH_NAMES, WEEKDAY_HEADINGS } from "@/lib/calendar-names"
import { dayClassName, dayLabel, dayLines, dayLook } from "@/lib/day-labels"
import type { DayMap, MonthRange } from "@/lib/day-map"
import { useIsMobile } from "@/lib/use-is-mobile"
import { useRovingDate } from "@/lib/use-roving-date"
import type { PlanPreview } from "@/lib/plan-preview"
import { cn } from "@/lib/utils"

const tip = createDayTooltip()

export type PickedRange = { from: string; to: string | null }

/** First press picks a day, the second the last day, a third starts over. The same day again clears it. */
export function pressDay(range: PickedRange | null, date: string): PickedRange | null {
  if (!range || range.to !== null) return { from: date, to: null }
  if (date === range.from) return null
  return date < range.from ? { from: date, to: range.from } : { from: range.from, to: date }
}

/** Two months side by side, one on a phone. Picked days take the colour of the kind they will use. */
export function DatePicker({ months, start, dayMap, todayKey, range, preview, onChange }: {
  /** Every month that can be shown. */
  months: MonthRange[]
  /** The date the picker opens on. */
  start: string
  dayMap: DayMap
  todayKey: string
  range: PickedRange | null
  preview: PlanPreview | null
  onChange: (range: PickedRange | null) => void
}) {
  const shownCount = useIsMobile() ? 1 : 2
  const indexOf = (date: string) => Math.max(0, months.findIndex((m) => monthDates(m)[0].slice(0, 7) === date.slice(0, 7)))
  const [first, setFirst] = useState(() => indexOf(start))
  const last = months.length - shownCount
  const at = Math.min(first, last)
  const shown = months.slice(at, at + shownCount)

  const all = useMemo(() => months.flatMap(monthDates), [months])
  const { tabStop, register, onKeyDown, onFocusDate } = useRovingDate({
    visible: shown.flatMap(monthDates),
    all,
    start,
    onLeave: (date) => setFirst(Math.min(last, date < monthDates(shown[0])[0] ? indexOf(date) : indexOf(date) - shownCount + 1)),
  })

  const step = (by: 1 | -1) => setFirst(Math.max(0, Math.min(last, at + by)))
  const missing = new Set(preview?.missing)

  return (
    <div className="picker relative grid gap-7 sm:grid-cols-2" onKeyDown={onKeyDown}>
      <Button variant="square" className="absolute top-0 left-0 size-[34px]" aria-label="Föregående månad" disabled={at === 0} onClick={() => step(-1)}>
        <ChevronLeft aria-hidden />
      </Button>
      <Button variant="square" className="absolute top-0 right-0 size-[34px]" aria-label="Nästa månad" disabled={at >= last} onClick={() => step(1)}>
        <ChevronRight aria-hidden />
      </Button>
      {shown.map((m) => {
        const name = `${MONTH_NAMES[m.month]} ${m.year}`
        return (
          <div key={name} role="group" aria-label={name}>
            <p aria-hidden className="mb-2 grid h-[34px] place-items-center font-semibold tracking-[-0.02em] sm:text-[15px]">
              <span>{MONTH_NAMES[m.month]} <span className="font-medium text-ink-mute">{m.year}</span></span>
            </p>
            <div aria-hidden className="mb-1 grid grid-cols-7 gap-x-1 text-center text-xs text-ink-mute">
              {WEEKDAY_HEADINGS.map((d) => <span key={d}>{d[0]}</span>)}
            </div>
            <MonthDays range={m} className="gap-1">
              {(date) => {
                const info = dayMap[date]
                const picked = !!range && date >= range.from && date <= (range.to ?? range.from)
                const kind = preview?.picks[date]
                return (
                  <Tooltip.Trigger
                    handle={tip}
                    payload={dayLines(date, info)}
                    delay={DAY_TOOLTIP_DELAY}
                    // Only days with a name have something to add to what the calendar shows.
                    disabled={!info?.holidayName}
                    ref={(el: HTMLElement | null) => register(date, el as HTMLButtonElement | null)}
                    data-date={date}
                    tabIndex={date === tabStop ? 0 : -1}
                    aria-pressed={picked}
                    aria-label={dayLabel(date, info, todayKey)}
                    onFocus={() => onFocusDate(date)}
                    onClick={() => onChange(pressDay(range, date))}
                    className={cn(
                      dayClassName(kind ?? dayLook(info), { today: date === todayKey, past: date < todayKey && !picked }),
                      info?.plannedId && "day--planned",
                      picked && "day--picked",
                      missing.has(date) && "day--missing",
                    )}
                  >
                    {Number(date.slice(8))}
                  </Tooltip.Trigger>
                )
              }}
            </MonthDays>
          </div>
        )
      })}
      <DayTooltip handle={tip} />
    </div>
  )
}
