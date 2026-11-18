import { Check } from "lucide-react"
import { POOL_LABELS } from "@/lib/planning-utils"
import { dayWord, formatDays } from "@/lib/planning-view"
import { cn } from "@/lib/utils"
import type { PoolBreakdown, PoolType } from "./heatmap-context"

const POOL_ORDER: PoolType[] = ["stored", "normal", "extra"]
const POOL_DOT: Record<PoolType, string> = {
  normal: "bg-[var(--cell-normal)]",
  stored: "bg-[var(--cell-stored)]",
  extra: "bg-[var(--cell-extra)]",
}

interface PlanPoolTilesProps {
  selected: PoolType[]
  /** Pools that exist for the user and have days left. */
  usable: PoolType[]
  /** Pools that exist for the user at all. */
  available: PoolType[]
  breakdown: PoolBreakdown
  onToggle: (pool: PoolType) => void
}

/** Multi-select pool tiles for a range plan. At least one pool stays selected; pools without days cannot be picked. */
export function PlanPoolTiles({ selected, usable, available, breakdown, onToggle }: PlanPoolTilesProps) {
  return (
    <div role="group" aria-label="Dra från" className="grid grid-cols-3 gap-1.5">
      {POOL_ORDER.map((pool) => {
        const isSelected = selected.includes(pool)
        const unavailable = !usable.includes(pool)
        const isLastSelected = isSelected && selected.length === 1
        const hint = unavailable ? (!available.includes(pool) ? "Finns inte" : "Inga dagar kvar") : null
        const lastHint = isLastSelected && usable.length > 1 ? "Minst en pool måste vara vald" : undefined
        return (
          <button
            key={pool}
            type="button"
            role="checkbox"
            aria-checked={isSelected}
            aria-disabled={isLastSelected || undefined}
            aria-label={`${POOL_LABELS[pool]}, ${formatDays(breakdown[pool])} ${dayWord(breakdown[pool])} kvar${hint || lastHint ? `. ${hint ?? lastHint}` : ""}`}
            disabled={unavailable}
            title={lastHint}
            onClick={() => !isLastSelected && onToggle(pool)}
            className={cn(
              "relative flex min-w-0 cursor-pointer flex-col items-start gap-0.5 rounded-md border px-2.5 py-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent",
              isSelected ? "border-accent bg-accent-soft" : "border-hairline hover:border-hairline-strong",
              unavailable && "cursor-not-allowed opacity-40",
              isLastSelected && "cursor-default",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "absolute top-2 right-2 flex size-4 items-center justify-center rounded-[5px] border",
                isSelected ? "border-accent bg-accent" : "border-hairline-strong",
              )}
            >
              {isSelected && <Check className="size-2.5 stroke-[4] text-on" />}
            </span>
            <span className={cn("flex items-center gap-1.5 text-xs font-medium", isSelected ? "text-accent-ink" : "text-ink-mute")}>
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", POOL_DOT[pool])} />
              <span className="truncate">{POOL_LABELS[pool]}</span>
            </span>
            <span className="text-lg leading-none font-semibold tracking-tight text-ink tabular-nums">{formatDays(breakdown[pool])}</span>
            {hint && <span className="text-[11px] text-ink-mute">{hint}</span>}
          </button>
        )
      })}
    </div>
  )
}
