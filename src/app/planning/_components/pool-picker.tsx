"use client"

import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { POOL_LABELS } from "@/lib/planning-utils"
import { formatDays } from "@/lib/planning-view"
import type { PoolBreakdown, PoolType } from "./heatmap-context"

const POOL_ORDER: PoolType[] = ["normal", "stored", "extra"]

interface PoolPickerProps {
  value: PoolType
  onChange: (pool: PoolType) => void
  /** Days left per pool. A pool with nothing left is disabled unless it is the current value. */
  remaining: PoolBreakdown
}

/** Three-segment pool control: "Normal 25 · Sparade 5 · Extra 5". Never wraps or clips. */
export function PoolPicker({ value, onChange, remaining }: PoolPickerProps) {
  return (
    <ToggleGroupPrimitive
      value={[value]}
      aria-label="Pool"
      onValueChange={(vals) => {
        if (vals.length > 0) onChange(vals[0] as PoolType)
      }}
      className="flex w-full gap-0.5 rounded-pill bg-hairline p-0.5"
    >
      {POOL_ORDER.map((pool) => (
        <TogglePrimitive
          key={pool}
          value={pool}
          aria-label={`${POOL_LABELS[pool]}, ${formatDays(remaining[pool])} dagar kvar`}
          disabled={remaining[pool] <= 0 && value !== pool}
          className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-pill px-2 py-1.5 text-xs font-medium whitespace-nowrap text-ink-mute outline-none transition-all hover:text-ink focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-40 data-[pressed]:bg-surface data-[pressed]:text-ink data-[pressed]:shadow-sh-1"
        >
          {POOL_LABELS[pool]}
          <span className="tabular-nums text-ink-mute">{formatDays(remaining[pool])}</span>
        </TogglePrimitive>
      ))}
    </ToggleGroupPrimitive>
  )
}
