"use client"

import { AlertTriangle } from "lucide-react"
import { POOL_LABELS, formatShortDate } from "@/lib/planning-utils"
import { dayWord, formatDays, greeting, type NextBreak } from "@/lib/planning-view"
import type { PoolBreakdown } from "./heatmap-context"

const POOLS = ["normal", "stored", "extra"] as const

export interface SummaryPanelProps {
  /** Days left across all pools (may be negative after a settings change). */
  remaining: number
  /** Planned day value (halves counted as 0.5) in the viewed window. */
  planned: number
  poolBreakdown: PoolBreakdown
  /** null = hide the "next break" sentence (viewing a window that is not the current one). */
  next: NextBreak | null
  expiringWithin30Days: string | null
  /** Which accrual year the normal-pool figure counts, e.g. "Semesterår 2026/27". */
  balanceLabel?: string
  /** Set when some holidays could not be loaded, so days may be shown wrongly. */
  holidayWarning?: string | null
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

export function SummaryPanel({ remaining, planned, poolBreakdown, next, expiringWithin30Days, balanceLabel, holidayWarning }: SummaryPanelProps) {
  const g = greeting(remaining)
  const total = planned + Math.max(0, remaining)
  const pct = total > 0 ? Math.min(100, Math.max(0, (planned / total) * 100)) : 0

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

      <div
        className="mt-4 h-2 overflow-hidden rounded-pill bg-hairline"
        role="progressbar"
        aria-label="Planerade dagar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-valuetext={`${formatDays(planned)} av ${formatDays(total)} dagar planerade`}
      >
        <div className="h-full rounded-pill bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-xs text-ink-mute">
        <span>{formatDays(planned)} planerade</span>
        <span>{formatDays(Math.max(0, remaining))} kvar</span>
      </div>

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Dagar kvar per pool">
        {POOLS.map((pool) => (
          <li
            key={pool}
            className="flex items-center gap-1.5 rounded-pill border border-hairline px-2.5 py-1 text-xs text-ink"
            style={{ opacity: poolBreakdown[pool] > 0 ? 1 : 0.55 }}
          >
            <span className="size-2 rounded-full" style={{ backgroundColor: `var(--cell-${pool})` }} aria-hidden="true" />
            {POOL_LABELS[pool]}
            <span className="font-medium tabular-nums">{formatDays(poolBreakdown[pool])}</span>
          </li>
        ))}
      </ul>

      {balanceLabel && <p className="mt-2 text-xs text-ink-mute">Saldot gäller {balanceLabel.toLowerCase()}.</p>}

      {expiringWithin30Days && (
        <p
          className="mt-3 flex w-fit items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-medium text-warn"
          style={{ backgroundColor: "color-mix(in srgb, var(--warn) 12%, transparent)" }}
        >
          <AlertTriangle className="size-3 flex-shrink-0" />
          Dagar går ut {formatShortDate(expiringWithin30Days)}
        </p>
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
