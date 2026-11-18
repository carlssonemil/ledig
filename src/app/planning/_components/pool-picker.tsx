"use client"

import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { POOL_LABELS } from "@/lib/planning-utils"
import { dayWord, formatDays } from "@/lib/planning-view"
import type { PoolBreakdown, PoolType } from "./heatmap-context"

const POOL_ORDER: PoolType[] = ["normal", "stored", "extra"]

/** The same colors the pool has in the year grid. */
const POOL_DOT: Record<PoolType, string> = {
  normal: "bg-[var(--cell-normal)]",
  stored: "bg-[var(--cell-stored)]",
  extra: "bg-[var(--cell-extra)]",
}

interface PoolPickerProps {
  value: PoolType
  onChange: (pool: PoolType) => void
  /** Days left per pool. A pool with nothing left is disabled unless it is the current value. */
  remaining: PoolBreakdown
}

/** Three tiles, each with the pool's grid color, name and days left. Never wraps or clips. */
export function PoolPicker({ value, onChange, remaining }: PoolPickerProps) {
  return (
    <ToggleGroupPrimitive
      value={[value]}
      aria-label="Pool"
      onValueChange={(vals) => {
        if (vals.length > 0) onChange(vals[0] as PoolType)
      }}
      className="grid grid-cols-3 gap-1.5"
    >
      {POOL_ORDER.map((pool) => (
        <TogglePrimitive
          key={pool}
          value={pool}
          aria-label={`${POOL_LABELS[pool]}, ${formatDays(remaining[pool])} ${dayWord(remaining[pool])} kvar`}
          disabled={remaining[pool] <= 0 && value !== pool}
          className="group flex min-w-0 cursor-pointer flex-col items-start gap-0.5 rounded-md border border-hairline px-2.5 py-2 text-left outline-none transition-colors hover:border-hairline-strong focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-40 data-[pressed]:border-accent data-[pressed]:bg-accent-soft"
        >
          <span className="flex items-center gap-1.5 text-xs font-medium text-ink-mute group-data-[pressed]:text-accent-ink">
            <span aria-hidden className={`size-2 shrink-0 rounded-full ${POOL_DOT[pool]}`} />
            <span className="truncate">{POOL_LABELS[pool]}</span>
          </span>
          <span className="text-lg leading-none font-semibold tracking-tight text-ink tabular-nums">
            {formatDays(remaining[pool])}
          </span>
        </TogglePrimitive>
      ))}
    </ToggleGroupPrimitive>
  )
}
