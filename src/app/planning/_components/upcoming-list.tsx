"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { formatShortDate } from "@/lib/planning-utils"
import { dayWord, formatDays, type Period } from "@/lib/planning-view"

export interface UpcomingListProps {
  periods: Period[]
  todayKey: string
  /** "upcoming" lists only periods that have not ended yet; "all" lists every period (other years). */
  mode: "upcoming" | "all"
  /** Items shown on desktop before "Visa alla". */
  limit?: number
  /** Items shown below the lg breakpoint before "Visa alla" (done with CSS, no JS breakpoint). */
  compactLimit?: number
}

function relative(p: Period, todayKey: string): string {
  if (p.end < todayKey) return "avklarad"
  if (p.start <= todayKey) return "pågår"
  const days = Math.round((new Date(p.start + "T00:00:00").getTime() - new Date(todayKey + "T00:00:00").getTime()) / 864e5)
  return `om ${days} ${dayWord(days)}`
}

export function UpcomingList({ periods, todayKey, mode, limit = 4, compactLimit = 2 }: UpcomingListProps) {
  const [expanded, setExpanded] = useState(false)
  const items = mode === "upcoming" ? periods.filter((p) => p.end >= todayKey) : periods
  const visible = expanded ? items : items.slice(0, limit)

  return (
    <section>
      <h2 className="mb-3 text-[11.5px] font-medium tracking-[0.07em] text-ink-mute uppercase">
        {mode === "upcoming" ? "Framöver" : "Perioder"}
      </h2>

      {items.length === 0 ? (
        <p className="text-sm text-ink-mute">
          {mode === "upcoming" ? "Inget planerat framöver." : "Inget planerat det här året."}
        </p>
      ) : (
        <ol className="relative ml-1.5 border-l border-hairline pl-6">
          {visible.map((p, i) => (
            <li
              key={p.id}
              className={cn(
                "relative flex items-baseline justify-between gap-3 pb-5",
                !expanded && i >= compactLimit && "max-lg:hidden",
              )}
            >
              <span
                className="absolute top-2 -left-[30px] size-[11px] rounded-full ring-4 ring-bg"
                style={{ backgroundColor: `var(--cell-${p.pool})` }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate font-serif text-xl font-medium tracking-[-0.015em] text-ink">{p.name}</p>
                <p className="text-[12.5px] text-ink-mute">
                  {p.start === p.end ? formatShortDate(p.start) : `${formatShortDate(p.start)} – ${formatShortDate(p.end)}`}
                  {" · "}
                  {relative(p, todayKey)}
                </p>
              </div>
              <p className="font-serif text-[27px] font-light tracking-[-0.03em] whitespace-nowrap text-ink tabular-nums">
                {formatDays(p.days)}
                <small className="ml-1 font-sans text-xs tracking-normal text-ink-mute">{dayWord(p.days)}</small>
              </p>
            </li>
          ))}
        </ol>
      )}

      {items.length > compactLimit && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={cn(
            "cursor-pointer text-[13px] text-ink-mute underline underline-offset-4 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ring",
            items.length <= limit && "lg:hidden",
          )}
        >
          {expanded ? "Visa färre" : "Visa alla"}
        </button>
      )}
    </section>
  )
}
