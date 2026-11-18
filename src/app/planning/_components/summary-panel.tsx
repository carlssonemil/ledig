"use client"

import { AlertTriangle } from "lucide-react"
import { formatShortDate } from "@/lib/planning-utils"
import { dayWord, formatDays, greeting, type NextBreak, type Period } from "@/lib/planning-view"
import type { MonthRange } from "@/lib/day-map"
import { expiryText, type PoolExpiry } from "@/lib/pool-expiry"
import { datePct } from "@/lib/year-grid"
import type { PoolBreakdown } from "./heatmap-context"
import { YearTimeline } from "./year-timeline"

export interface SummaryPanelProps {
  /** Days left across all pools (may be negative after a settings change). */
  remaining: number
  /** Planned day value (halves counted as 0.5) in the viewed window. */
  planned: number
  /** Live balance per pool; an expiry flag is only drawn for a pool that still has days left. */
  poolBreakdown: PoolBreakdown
  /** null = hide the "next break" sentence (viewing a window that is not the current one). */
  next: NextBreak | null
  /** When stored and extra days expire; drawn as flags on the timeline when inside the viewed window. */
  expiries: PoolExpiry[]
  /** Set when some holidays could not be loaded, so days may be shown wrongly. */
  holidayWarning?: string | null
  /** The breaks drawn on the year timeline, the months it spans and today (for its "Idag" marker). */
  periods: Period[]
  months: MonthRange[]
  todayKey: string
}

function Lede({ planned, total, next }: { planned: number; total: number; next: NextBreak | null }) {
  if (planned === 0) {
    return <>Inget planerat än – välj en dag eller tryck Planera semester.</>
  }
  return (
    <>
      Du har planerat{" "}
      <b className="font-semibold text-ink">
        {formatDays(planned)} av {formatDays(total)}
      </b>{" "}
      dagar.
      {next?.kind === "upcoming" && (
        <>
          {" "}
          Nästa ledighet är <b className="font-semibold text-ink">{next.name.toLowerCase()}</b> – om {next.daysTo}{" "}
          {dayWord(next.daysTo)}.
        </>
      )}
      {next?.kind === "ongoing" && (
        <>
          {" "}
          <b className="font-semibold text-ink">{next.name}</b> pågår nu – slutar {formatShortDate(next.endKey)}.
        </>
      )}
      {next?.kind === "none" && <> Inget planerat framöver.</>}
    </>
  )
}

export function SummaryPanel({ remaining, planned, poolBreakdown, next, expiries, holidayWarning, periods, months, todayKey }: SummaryPanelProps) {
  const g = greeting(remaining)
  const total = planned + Math.max(0, remaining)
  const flags = expiries.filter((e) => poolBreakdown[e.pool] > 0 && datePct(months, e.date) !== null)

  return (
    <div>
      <h1 className="font-serif text-[34px] leading-[1.02] font-light tracking-[-0.035em] text-ink sm:text-[44px]">
        {g.lead}
        <em className="font-normal text-accent-ink italic">{g.figure}</em>
        {g.tail}
      </h1>
      <p className="mt-3 text-[14.5px] leading-[1.55] text-ink-mute">
        <Lede planned={planned} total={total} next={next} />
      </p>

      <YearTimeline periods={periods} months={months} todayKey={todayKey} expiries={flags} />

      {flags.length > 0 && (
        <ul className="sr-only">
          {flags.map((e) => (
            <li key={`${e.pool}-${e.date}`}>{expiryText(e)}</li>
          ))}
        </ul>
      )}

      {holidayWarning && (
        <p role="status" className="mt-3 flex items-start gap-1.5 text-xs font-medium text-warn">
          <AlertTriangle className="mt-px size-3 flex-shrink-0" />
          {holidayWarning}
        </p>
      )}
    </div>
  )
}
