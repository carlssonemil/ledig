import { Check } from "lucide-react"
import { PoolSwatch, POOL_CHECK, POOL_SELECTED } from "@/components/pool-swatch"
import { formatDateList } from "@/lib/blocked-pools"
import type { PoolExpiry } from "@/lib/pool-expiry"
import { POOL_LABELS } from "@/lib/planning-utils"
import { dayWord, formatDays } from "@/lib/planning-view"
import { cn } from "@/lib/utils"
import type { PoolBreakdown, PoolType } from "./heatmap-context"
import { deductionNote, deductionOrder } from "./plan-summary"

const POOL_ORDER: PoolType[] = ["stored", "normal", "extra"]
interface PlanPoolTilesProps {
  selected: PoolType[]
  /** Pools that exist for the user and have days left. */
  usable: PoolType[]
  /** Pools that exist for the user at all. */
  available: PoolType[]
  breakdown: PoolBreakdown
  onToggle: (pool: PoolType) => void
  /** When stored and extra days expire; the earliest one is shown on that pool's tile while it has days left. */
  expiries?: PoolExpiry[]
  /** Sub-line of the Normal tile, e.g. "Semesterår 2026/27". */
  normalNote?: string
}

/** Multi-select pool tiles for a range plan. At least one pool stays selected; pools without days cannot be picked. */
export function PlanPoolTiles({ selected, usable, available, breakdown, onToggle, expiries = [], normalNote }: PlanPoolTilesProps) {
  return (
    <div role="group" aria-label="Dra från" className="grid grid-cols-3 gap-1.5">
      {POOL_ORDER.map((pool) => {
        const isSelected = selected.includes(pool)
        const unavailable = !usable.includes(pool)
        const isLastSelected = isSelected && selected.length === 1
        const hint = unavailable ? (!available.includes(pool) ? "Finns inte" : "Inga dagar kvar") : null
        const expiry = pool === "normal" || breakdown[pool] <= 0 ? undefined : expiries.find((e) => e.pool === pool)
        const expiryNote = expiry ? `utgår ${formatDateList([expiry.date])}` : null
        const detail = expiryNote ?? (pool === "normal" ? (normalNote ?? null) : null)
        const note = hint ?? detail ?? (pool === "normal" ? "dagar kvar" : null)
        const spokenDetail = detail ? detail.charAt(0).toUpperCase() + detail.slice(1) : null
        const lastHint = isLastSelected && usable.length > 1 ? "Minst en pool måste vara vald" : undefined
        const spoken = [hint ?? lastHint, spokenDetail].filter(Boolean).join(". ")
        return (
          <button
            key={pool}
            type="button"
            role="checkbox"
            aria-checked={isSelected}
            aria-disabled={isLastSelected || undefined}
            aria-label={`${POOL_LABELS[pool]}, ${formatDays(breakdown[pool])} ${dayWord(breakdown[pool])} kvar${spoken ? `. ${spoken}` : ""}`}
            disabled={unavailable}
            title={lastHint}
            onClick={() => !isLastSelected && onToggle(pool)}
            className={cn(
              "relative flex min-w-0 cursor-pointer flex-col items-start gap-0.5 rounded-md border px-2.5 py-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent",
              isSelected ? POOL_SELECTED[pool] : "border-hairline hover:border-hairline-strong",
              unavailable && "cursor-not-allowed opacity-40",
              isLastSelected && "cursor-default",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "absolute top-2 right-2 flex size-4 items-center justify-center rounded-[5px] border",
                isSelected ? POOL_CHECK[pool] : "border-hairline-strong",
              )}
            >
              {isSelected && <Check className="size-2.5 stroke-[4] text-on" />}
            </span>
            <span className={cn("flex items-center gap-1.5 text-xs font-medium", isSelected ? "text-ink" : "text-ink-mute")}>
              <PoolSwatch pool={pool} />
              <span className="truncate">{POOL_LABELS[pool]}</span>
            </span>
            <span className="text-lg leading-none font-semibold tracking-tight text-ink tabular-nums">{formatDays(breakdown[pool])}</span>
            {note && <span className="text-[11px] text-ink-mute">{note}</span>}
          </button>
        )
      })}
    </div>
  )
}

const TAG: Record<PoolType, string> = {
  normal: "bg-[var(--cell-normal-soft)]",
  stored: "bg-[var(--cell-stored-soft)]",
  extra: "bg-[var(--cell-extra-soft)]",
}

/** Which pools a range is drawn from: a plain sentence for one pool, tinted tags in drawing order for several. */
export function DeductionNote({ selected }: { selected: PoolType[] }) {
  const order = deductionOrder(selected)
  if (order.length <= 1) return <p className="mt-2 text-xs text-ink-mute">{deductionNote(selected)}</p>
  return (
    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-ink-mute">
      <span className="sr-only">{deductionNote(selected)}</span>
      <span aria-hidden="true">Dras i ordning:</span>
      {order.map((pool, i) => (
        <span key={pool} aria-hidden="true" className="inline-flex items-center gap-1.5">
          {i > 0 && <span>→</span>}
          <span className={cn("rounded-[6px] px-1.5 py-px font-medium text-ink", TAG[pool])}>{POOL_LABELS[pool]}</span>
        </span>
      ))}
    </p>
  )
}
