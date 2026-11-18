"use client"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { MONTH_ABBR } from "@/lib/calendar-names"
import type { MonthRange } from "@/lib/day-map"
import { formatShortDate, POOL_LABELS } from "@/lib/planning-utils"
import { dayWord, formatDays, type Period } from "@/lib/planning-view"
import { labelPlacements, ribbonMonthMarks, ribbonSegments, todayPct } from "@/lib/year-grid"
import { useElementWidth } from "@/lib/use-element-width"

/** Width assumed for label placement before the element is measured (and on the server). */
const FALLBACK_WIDTH = 1100
/** Room reserved around the "Idag" marker text. */
const IDAG_LABEL_PX = 28

export interface YearTimelineProps {
  periods: Period[]
  months: MonthRange[]
  todayKey: string
}

/**
 * The viewed year as one bar: each break is a segment (pool colour, named), month marks underneath and an "Idag"
 * marker over the elapsed part. Decorative: the break list carries the same information for assistive tech.
 */
export function YearTimeline({ periods, months, todayKey }: YearTimelineProps) {
  const [ref, width] = useElementWidth(FALLBACK_WIDTH)
  const segments = ribbonSegments(periods, months)
  const marks = ribbonMonthMarks(months)
  const now = todayPct(months, todayKey)
  // The "Idag" text sits in the same band as the break names, so names keep clear of it.
  const placements = new Map(labelPlacements(segments, width, undefined, now === null ? undefined : { atPct: now, widthPx: IDAG_LABEL_PX }).map((p) => [p.id, p.anchor]))

  return (
    <div ref={ref} aria-hidden="true" className="relative mt-4 h-16 select-none">
      <div className="absolute inset-x-0 top-[26px] h-2.5 rounded-full bg-[var(--cell-empty)]" />
      {marks.slice(1).map((m) => (
        <span key={m.key} className="absolute top-[22px] h-[18px] w-px bg-hairline-strong" style={{ left: `${m.leftPct}%` }} />
      ))}

      {segments.map((s) => (
        <Tooltip key={s.id}>
          <TooltipTrigger
            render={
              <div
                data-period={s.id}
                className="absolute top-[26px] h-2.5 min-w-[7px] rounded-full"
                style={{ left: `${s.leftPct}%`, width: `${s.widthPct}%`, backgroundColor: `var(--cell-${s.pool})` }}
              />
            }
          />
          <TooltipContent side="top" className="flex flex-col gap-0.5">
            <span className="font-medium">
              {s.start === s.end ? formatShortDate(s.start) : `${formatShortDate(s.start)} – ${formatShortDate(s.end)}`}
            </span>
            <span className="opacity-75">
              {formatDays(s.days)} {dayWord(s.days)} · {POOL_LABELS[s.pool]}
            </span>
          </TooltipContent>
        </Tooltip>
      ))}

      {/* The elapsed part fades like past day cells do. */}
      {now !== null && <div className="pointer-events-none absolute top-[26px] left-0 h-2.5 rounded-l-full bg-bg/50" style={{ width: `${now}%` }} />}

      {segments.map((s) => {
        const anchor = placements.get(s.id)
        if (!anchor) return null
        const at = anchor === "end" ? s.leftPct + s.widthPct : s.leftPct + s.widthPct / 2
        return (
          <span
            key={s.id}
            className="absolute top-1 hidden text-[11px] whitespace-nowrap text-ink sm:block"
            style={{ left: `${at}%`, transform: `translateX(${anchor === "end" ? "-100%" : "-50%"})` }}
          >
            {s.name}
          </span>
        )
      })}

      {now !== null && (
        <span className="absolute top-5 h-[22px] w-0.5 rounded-full bg-ink" style={{ left: `${now}%` }}>
          <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 text-[10px] text-ink">Idag</span>
        </span>
      )}

      {marks.map((m) => (
        <span key={m.key} className="absolute top-[42px] -translate-x-1/2 text-[10px] text-ink-mute" style={{ left: `${m.centerPct}%` }}>
          {MONTH_ABBR[m.month]}
        </span>
      ))}
    </div>
  )
}
