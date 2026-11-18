import type { PoolType } from "@/app/planning/_components/heatmap-context"
import { cn } from "@/lib/utils"

const SWATCH: Record<PoolType, string> = {
  normal: "bg-[var(--cell-normal)]",
  stored: "bg-[var(--cell-stored)]",
  extra: "bg-[var(--cell-extra)]",
}

/** The pool's colour as a small rounded square, the same shape as a day cell. */
export function PoolSwatch({ pool, className }: { pool: PoolType; className?: string }) {
  return <span aria-hidden="true" data-pool-swatch={pool} className={cn("inline-block size-3 shrink-0 rounded-[4px]", SWATCH[pool], className)} />
}

/** Selected tile: the pool's soft tint with its solid colour as border. */
export const POOL_SELECTED: Record<PoolType, string> = {
  normal: "bg-[var(--cell-normal-soft)] border-[var(--cell-normal)]",
  stored: "bg-[var(--cell-stored-soft)] border-[var(--cell-stored)]",
  extra: "bg-[var(--cell-extra-soft)] border-[var(--cell-extra)]",
}

/** Same as POOL_SELECTED for base-ui toggles, which expose state as `data-pressed`. */
export const POOL_PRESSED: Record<PoolType, string> = {
  normal: "data-[pressed]:bg-[var(--cell-normal-soft)] data-[pressed]:border-[var(--cell-normal)]",
  stored: "data-[pressed]:bg-[var(--cell-stored-soft)] data-[pressed]:border-[var(--cell-stored)]",
  extra: "data-[pressed]:bg-[var(--cell-extra-soft)] data-[pressed]:border-[var(--cell-extra)]",
}

/** Filled check box of a selected tile. */
export const POOL_CHECK: Record<PoolType, string> = {
  normal: "border-[var(--cell-normal)] bg-[var(--cell-normal)]",
  stored: "border-[var(--cell-stored)] bg-[var(--cell-stored)]",
  extra: "border-[var(--cell-extra)] bg-[var(--cell-extra)]",
}
