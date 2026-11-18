"use client"

import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Popover, PopoverContent } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { MONTH_NAMES, WEEKDAY_HEADINGS } from "@/lib/calendar-names"
import { pad2 } from "@/lib/date-key"
import { cellClassName, cellStyle, cellVisual, dayTooltipLines } from "@/lib/day-labels"
import type { DayInfo, DayMap, MonthRange } from "@/lib/day-map"
import { formatDays, monthKey } from "@/lib/planning-view"
import { initialTabStop, nextGridDate, type ArrowKey } from "@/lib/year-grid"
import { useLastDefined } from "../_hooks/use-last-defined"

export interface YearGridProps {
  months: MonthRange[]
  dayMap: DayMap
  /** Planned days per "YYYY-MM" (see plannedByMonth). */
  plannedByMonth: Record<string, number>
  todayKey: string
  selectedDate: string | null
  loading?: boolean
  onSelectDate: (date: string) => void
  onClose: () => void
  /** Desktop only: content of the popover anchored to the selected day (omitted = no popover; the drawer is the parent's). */
  editor?: ReactNode
  /** Window year; changing it slides the grid. */
  year: number
  slideDir: 1 | -1
  /** Fires when the grid's enter animation for a new year has finished. */
  onSlideComplete: () => void
}

const ARROWS: readonly string[] = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]
const WEEKDAY_INITIALS = WEEKDAY_HEADINGS.map((d) => d[0])

const dateKey = ({ year, month }: MonthRange, day: number) => `${year}-${pad2(month + 1)}-${pad2(day)}`
const daysIn = ({ year, month }: MonthRange) => new Date(year, month + 1, 0).getDate()
const isInteractive = (info: DayInfo | undefined) => cellVisual(info).kind !== "weekend"

/** Every interactive date of the window, ascending (a planned day on a non-working weekday counts, a plain weekend does not). */
function plannableDates(months: MonthRange[], dayMap: DayMap): string[] {
  const out: string[] = []
  for (const range of months) {
    for (let d = 1; d <= daysIn(range); d++) {
      const date = dateKey(range, d)
      if (isInteractive(dayMap[date])) out.push(date)
    }
  }
  return out
}

interface DayButtonProps {
  date: string
  info: DayInfo | undefined
  todayKey: string
  selected: boolean
  tabbable: boolean
  /** Opens the day, or closes it when it is already open. */
  onActivate: (date: string) => void
  onFocusDate: (date: string) => void
  registerButton: (date: string, el: HTMLButtonElement | null) => void
}

const DayButton = memo(function DayButton({ date, info, todayKey, selected, tabbable, onActivate, onFocusDate, registerButton }: DayButtonProps) {
  const visual = cellVisual(info)
  const isToday = date === todayKey
  const className = cellClassName("mini-cell", visual, { today: isToday, selected, past: date < todayKey })
  const lines = dayTooltipLines(date, info)
  const label = [...lines, ...(isToday ? ["idag"] : [])]

  if (visual.kind === "weekend") {
    return <span className={className} aria-hidden="true" />
  }

  // One persistent button per day (never swapped for another element), so focus survives opening the editor.
  const button = (
    <button
      ref={(el) => registerButton(date, el)}
      type="button"
      data-date={date}
      tabIndex={tabbable ? 0 : -1}
      className={className}
      style={cellStyle(visual)}
      aria-label={label.join(", ")}
      aria-current={isToday ? "date" : undefined}
      aria-haspopup="dialog"
      aria-expanded={selected}
      onClick={() => onActivate(date)}
      onFocus={() => onFocusDate(date)}
    />
  )

  return (
    <Tooltip disabled={selected}>
      <TooltipTrigger render={button} />
      <TooltipContent side="top" className="flex flex-col gap-0.5">
        {lines.map((line, i) => (
          <span key={i} className={i === 0 ? "font-medium" : "opacity-75"}>
            {line}
          </span>
        ))}
      </TooltipContent>
    </Tooltip>
  )
})

interface MonthBlockProps {
  range: MonthRange
  dayMap: DayMap
  planned: number
  todayKey: string
  /** The selected / tab-stop date when it falls in this month, else null (keeps the other months from re-rendering). */
  selectedDate: string | null
  tabDate: string | null
  loading?: boolean
  onActivate: (date: string) => void
  onFocusDate: (date: string) => void
  registerButton: (date: string, el: HTMLButtonElement | null) => void
}

function monthInfos(dayMap: DayMap, range: MonthRange): Array<DayInfo | undefined> {
  return Array.from({ length: daysIn(range) }, (_, i) => dayMap[dateKey(range, i + 1)])
}

/** Re-render a month only when something it shows changed, not on every edit elsewhere in the year. */
function sameMonth(a: MonthBlockProps, b: MonthBlockProps) {
  if (a.range.year !== b.range.year || a.range.month !== b.range.month) return false
  if (a.planned !== b.planned || a.todayKey !== b.todayKey || a.loading !== b.loading) return false
  if (a.selectedDate !== b.selectedDate || a.tabDate !== b.tabDate) return false
  if (a.onActivate !== b.onActivate || a.onFocusDate !== b.onFocusDate || a.registerButton !== b.registerButton) return false
  if (a.dayMap === b.dayMap) return true
  const before = monthInfos(a.dayMap, a.range)
  const after = monthInfos(b.dayMap, b.range)
  return before.every((info, i) => info === after[i])
}

const MonthBlock = memo(function MonthBlock({ range, dayMap, planned, todayKey, selectedDate, tabDate, loading, onActivate, onFocusDate, registerButton }: MonthBlockProps) {
  const { year, month } = range
  const offset = (new Date(year, month, 1).getDay() + 6) % 7

  return (
    <div role="group" aria-label={`${MONTH_NAMES[month]} ${year}`}>
      <div className="mb-1 flex items-baseline justify-between font-serif text-[15px] font-medium tracking-[-0.01em] text-ink">
        {MONTH_NAMES[month]}
        {!loading && planned > 0 && (
          <small className="font-sans text-[10.5px] font-medium tracking-normal text-ink-mute tabular-nums">{formatDays(planned)} d</small>
        )}
      </div>
      <div className="mb-px grid grid-cols-[repeat(7,var(--cell-size))] gap-[var(--cell-gap)]" aria-hidden="true">
        {WEEKDAY_INITIALS.map((d, i) => (
          <span key={i} className="text-center text-[9px] text-ink-mute">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-[repeat(7,var(--cell-size))] gap-[var(--cell-gap)]">
        {Array.from({ length: offset }, (_, i) => (
          <span key={`pad-${i}`} aria-hidden="true" />
        ))}
        {Array.from({ length: daysIn(range) }, (_, i) => {
          const date = dateKey(range, i + 1)
          if (loading) return <span key={date} className="mini-cell animate-pulse !bg-hairline" aria-hidden="true" />
          return (
            <DayButton
              key={date}
              date={date}
              info={dayMap[date]}
              todayKey={todayKey}
              selected={selectedDate === date}
              tabbable={tabDate === date}
              onActivate={onActivate}
              onFocusDate={onFocusDate}
              registerButton={registerButton}
            />
          )
        })}
      </div>
    </div>
  )
}, sameMonth)

/** The twelve months of the window as small day cells. Arrow keys move between days; the whole grid is one tab stop. */
export function YearGrid({ months, dayMap, plannedByMonth, todayKey, selectedDate, loading, onSelectDate, onClose, editor, year, slideDir, onSlideComplete }: YearGridProps) {
  const reduceMotion = useReducedMotion()

  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const registerButton = useCallback((date: string, el: HTMLButtonElement | null) => {
    if (el) buttons.current.set(date, el)
    else buttons.current.delete(date)
  }, [])

  const plannable = useMemo(() => plannableDates(months, dayMap), [months, dayMap])
  const [userStop, setUserStop] = useState<string | null>(null)
  const tabStop = userStop && plannable.includes(userStop) ? userStop : initialTabStop(plannable, todayKey)

  const selectedRef = useRef(selectedDate)
  useEffect(() => {
    selectedRef.current = selectedDate
  })

  // Closing from the keyboard or from inside the editor puts focus back on the day; an outside click keeps its own target.
  const closeReason = useRef<string | null>(null)
  const previousSelected = useRef<string | null>(null)
  useEffect(() => {
    const closed = previousSelected.current
    previousSelected.current = selectedDate
    if (selectedDate === null && closed && closeReason.current !== "outside-press") buttons.current.get(closed)?.focus()
    closeReason.current = null
  }, [selectedDate])

  const onActivate = useCallback(
    (date: string) => {
      if (selectedRef.current === date) onClose()
      else onSelectDate(date)
    },
    [onClose, onSelectDate],
  )

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!ARROWS.includes(e.key) || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
    // Events from the portaled editor bubble through React; only act on keys pressed on a day button.
    const from = e.target instanceof HTMLElement ? e.target.dataset.date : undefined
    if (!from) return
    e.preventDefault()
    const next = nextGridDate(plannable, from, e.key as ArrowKey)
    setUserStop(next)
    buttons.current.get(next)?.focus()
  }

  const anchorDate = useLastDefined(selectedDate)
  const inMonth = (range: MonthRange, date: string | null) => (date && date.startsWith(`${range.year}-${pad2(range.month + 1)}-`) ? date : null)

  return (
    <div className="year-grid" onKeyDown={onKeyDown}>
      {/* Padding (and the matching negative margin) keeps the focus, today and hover rings of edge cells from being clipped by the slide wrapper. */}
      <div className="relative -mx-1.5 overflow-hidden px-1.5 py-1.5">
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
            className="grid grid-cols-[repeat(2,max-content)] justify-start gap-x-[22px] gap-y-[18px] sm:grid-cols-[repeat(3,max-content)] md:grid-cols-[repeat(4,max-content)] wide:grid-cols-[repeat(6,max-content)]"
          >
            {months.map((range) => (
              <MonthBlock
                key={`${range.year}-${range.month}`}
                range={range}
                dayMap={dayMap}
                planned={plannedByMonth[monthKey(range.year, range.month)] ?? 0}
                todayKey={todayKey}
                selectedDate={inMonth(range, selectedDate)}
                tabDate={inMonth(range, tabStop)}
                loading={loading}
                onActivate={onActivate}
                onFocusDate={setUserStop}
                registerButton={registerButton}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {editor && (
        <Popover
          open={selectedDate !== null}
          onOpenChange={(open, details) => {
            if (open) return
            // The day buttons act on their own click; do not close on their pointer-down and reopen on the click.
            const target = details.event.target
            if (details.reason === "outside-press" && target instanceof Node && [...buttons.current.values()].some((b) => b.contains(target))) return
            closeReason.current = details.reason
            onClose()
          }}
        >
          <PopoverContent
            anchor={() => (anchorDate ? (buttons.current.get(anchorDate) ?? null) : null)}
            side="bottom"
            align="center"
            sideOffset={12}
            arrow
            className="w-80 gap-0 p-5"
          >
            {editor}
          </PopoverContent>
        </Popover>
      )}
    </div>
  )
}
