"use client"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { TipCard } from "@/components/tip-card"
import { PoolSwatch } from "@/components/pool-swatch"
import { MONTH_ABBR } from "@/lib/calendar-names"
import type { MonthRange } from "@/lib/day-map"
import { formatShortDate, POOL_LABELS } from "@/lib/planning-utils"
import { dayWord, formatDays, type Period } from "@/lib/planning-view"
import { expiryText, type PoolExpiry } from "@/lib/pool-expiry"
import { datePct, flagPlacements, labelPlacements, ribbonMonthMarks, ribbonSegments, todayPct } from "@/lib/year-grid"
import { useElementWidth } from "@/lib/use-element-width"

/** Width assumed for label placement before the element is measured (and on the server). */
const FALLBACK_WIDTH = 1100
/** Room reserved around the "Idag" marker text. */
const IDAG_LABEL_PX = 28

export interface YearTimelineProps {
  periods: Period[]
  months: MonthRange[]
  todayKey: string
  /** Stored/extra expiries inside the window with days left; each is a tick on the bar and a line under the months. */
  expiries?: PoolExpiry[]
}

/**
 * The viewed year as one bar: each break is a segment (pool colour, named), month marks underneath and an "Idag"
 * marker over the elapsed part. Decorative: the break list carries the same information for assistive tech.
 */
export function YearTimeline({ periods, months, todayKey, expiries = [] }: YearTimelineProps) {
  const [ref, width] = useElementWidth(FALLBACK_WIDTH)
  const segments = ribbonSegments(periods, months)
  const marks = ribbonMonthMarks(months)
  const now = todayPct(months, todayKey)
  // The "Idag" text sits in the same band as the break names, so names keep clear of it.
  const placements = new Map(labelPlacements(segments, width, undefined, now === null ? undefined : { atPct: now, widthPx: IDAG_LABEL_PX }).map((p) => [p.id, p.anchor]))

  const flags = expiries.flatMap((e) => {
    const pct = datePct(months, e.date)
    return pct === null ? [] : [{ ...e, id: `${e.pool}-${e.date}`, pct, text: expiryText(e) }]
  })
  const flagAnchors = new Map(flagPlacements(flags, width).map((p) => [p.id, p.anchor]))
  const shownFlags = flags.filter((f) => flagAnchors.has(f.id))

  return (
    <div ref={ref} aria-hidden="true" className={`relative mt-4 select-none ${shownFlags.length > 0 ? "h-[84px]" : "h-16"}`}>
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
          <TooltipContent side="top">
            <TipCard
              title={s.name}
              subtitle={s.start === s.end ? formatShortDate(s.start) : `${formatShortDate(s.start)} – ${formatShortDate(s.end)}`}
              pool={{ type: s.pool, name: POOL_LABELS[s.pool], note: `${formatDays(s.days)} ${dayWord(s.days)}` }}
            />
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

      {shownFlags.map((f) => (
        <span
          key={f.id}
          className="absolute top-[24px] h-[14px] w-0.5 -translate-x-1/2 rounded-full"
          style={{ left: `${f.pct}%`, backgroundColor: `var(--cell-${f.pool})` }}
        />
      ))}

      {marks.map((m) => (
        <span key={m.key} className="absolute top-[42px] -translate-x-1/2 text-[10px] text-ink-mute" style={{ left: `${m.centerPct}%` }}>
          {MONTH_ABBR[m.month]}
        </span>
      ))}

      {shownFlags.map((f) => {
        const anchor = flagAnchors.get(f.id)
        return (
          <span
            key={`${f.id}-text`}
            className="absolute top-[62px] inline-flex items-center gap-1.5 text-[11px] whitespace-nowrap text-ink-mute"
            style={{ left: `${f.pct}%`, transform: `translateX(${anchor === "end" ? "-100%" : anchor === "start" ? "0" : "-50%"})` }}
          >
            <PoolSwatch pool={f.pool} className="size-2.5" />
            {f.text}
          </span>
        )
      })}
    </div>
  )
}
