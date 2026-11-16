"use client"

import { memo, useCallback, useEffect, useRef, type ReactNode } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useLastDefined } from "../_hooks/use-last-defined"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent } from "@/components/ui/popover"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { cellClassName, cellStyle, cellVisual, dayTooltipLines } from "@/lib/day-labels"
import type { DayInfo, DayMap } from "@/lib/day-map"
import { MONTH_NAMES, WEEKDAY_HEADINGS } from "@/lib/calendar-names"
import { pad2 } from "@/lib/date-key"
import { LegendBar } from "@/components/legend-bar"

export interface MonthFocusProps {
  year: number
  /** 0-based */
  month: number
  dayMap: DayMap
  todayKey: string
  selectedDate: string | null
  loading?: boolean
  onSelectDate: (date: string) => void
  onClose: () => void
  /** Desktop only: content of the popover anchored to the selected day (omitted = no popover). */
  editor?: ReactNode
  onPrev: () => void
  onNext: () => void
  /** Slide direction for month changes. */
  dir?: 1 | -1
  /** Skip the slide (used while a new year is loading). */
  instant?: boolean
}

interface MonthSlideCustom {
  dir: number
  instant: boolean
  reduce: boolean
}

const MONTH_VARIANTS = {
  enter: (c: MonthSlideCustom) => ({ x: c.instant || c.reduce ? 0 : c.dir * 24, opacity: c.instant ? 1 : 0 }),
  center: { x: 0, opacity: 1 },
  exit: (c: MonthSlideCustom) => ({
    x: c.instant || c.reduce ? 0 : c.dir * -24,
    opacity: 0,
    transition: { duration: c.instant ? 0 : 0.12 },
  }),
}

interface DayButtonProps {
  date: string
  day: number
  info: DayInfo | undefined
  todayKey: string
  selected: boolean
  /** Opens the day, or closes it when it is already open. */
  onActivate: (date: string) => void
  registerButton: (date: string, el: HTMLButtonElement | null) => void
}

const DayButton = memo(function DayButton({ date, day, info, todayKey, selected, onActivate, registerButton }: DayButtonProps) {
  const visual = cellVisual(info)
  const isToday = date === todayKey
  const className = cellClassName("mf-cell", visual, { today: isToday, selected, past: date < todayKey })
  const lines = dayTooltipLines(date, info)
  const label = [...lines, ...(isToday ? ["idag"] : [])]

  if (visual.kind === "weekend") {
    return (
      <div className={className} role="img" aria-label={[...label, "ledig dag"].join(", ")} aria-current={isToday ? "date" : undefined}>
        {day}
      </div>
    )
  }

  // One persistent button per day (never swapped for another element), so focus survives opening the editor.
  const button = (
    <button
      ref={(el) => registerButton(date, el)}
      type="button"
      className={className}
      style={cellStyle(visual)}
      aria-label={label.join(", ")}
      aria-current={isToday ? "date" : undefined}
      aria-haspopup="dialog"
      aria-expanded={selected}
      onClick={() => onActivate(date)}
    >
      {day}
    </button>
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

export function MonthFocus({
  year,
  month,
  dayMap,
  todayKey,
  selectedDate,
  loading,
  onSelectDate,
  onClose,
  editor,
  onPrev,
  onNext,
  dir = 1,
  instant = false,
}: MonthFocusProps) {
  const reduceMotion = useReducedMotion()
  const custom: MonthSlideCustom = { dir, instant, reduce: !!reduceMotion }
  const slideKey = `${year}-${month}`
  const slideProps = {
    custom,
    variants: MONTH_VARIANTS,
    initial: "enter" as const,
    animate: "center" as const,
    exit: "exit" as const,
    transition: { duration: reduceMotion ? 0.01 : 0.18, ease: [0.4, 0, 0.2, 1] as const },
  }
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const offset = (new Date(year, month, 1).getDay() + 6) % 7

  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const registerButton = useCallback((date: string, el: HTMLButtonElement | null) => {
    if (el) buttons.current.set(date, el)
    else buttons.current.delete(date)
  }, [])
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

  const anchorDate = useLastDefined(selectedDate)

  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-3">
        {/* Only the title slides; the arrows stay put. */}
        <div className="relative min-w-0 flex-1">
          <AnimatePresence mode="popLayout" custom={custom} initial={false}>
            <motion.h2
              key={slideKey}
              {...slideProps}
              className="font-serif text-[44px] leading-[0.9] font-light tracking-[-0.04em] text-ink sm:text-[64px] xl:text-[84px]"
            >
              {MONTH_NAMES[month]}
              <span className="ml-3 text-[19px] font-normal tracking-normal text-ink-mute italic">{year}</span>
            </motion.h2>
          </AnimatePresence>
        </div>
        <div className="flex gap-2 pb-1">
          <Button variant="outline" size="icon-lg" rounded="pill" aria-label="Föregående månad" onClick={onPrev}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="outline" size="icon-lg" rounded="pill" aria-label="Nästa månad" onClick={onNext}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="mb-1.5 grid grid-cols-7 gap-1 pl-0.5 sm:gap-[7px]">
        {WEEKDAY_HEADINGS.map((d) => (
          <span key={d} className="text-[11px] tracking-[0.06em] text-ink-mute uppercase">
            {d}
          </span>
        ))}
      </div>

      <div className="relative">
        <AnimatePresence mode="popLayout" custom={custom} initial={false}>
          <motion.div key={slideKey} {...slideProps} className="grid grid-cols-7 gap-1 sm:gap-[7px]">
            {Array.from({ length: offset }, (_, i) => (
              <div key={`pad-${i}`} aria-hidden="true" />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1
              const date = `${year}-${pad2(month + 1)}-${pad2(day)}`
              if (loading) {
                return <div key={date} className="mf-cell animate-pulse !bg-hairline" aria-hidden="true" />
              }
              return (
                <DayButton
                  key={date}
                  date={date}
                  day={day}
                  info={dayMap[date]}
                  todayKey={todayKey}
                  selected={selectedDate === date}
                  onActivate={onActivate}
                  registerButton={registerButton}
                />
              )
            })}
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
            sideOffset={10}
            className="w-80 gap-0 p-4"
          >
            {editor}
          </PopoverContent>
        </Popover>
      )}

      <div className="mt-5">
        <LegendBar />
      </div>
    </div>
  )
}
