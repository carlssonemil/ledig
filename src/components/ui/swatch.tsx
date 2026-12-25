import type { PoolType } from "@/lib/day-map"
import { cn } from "@/lib/utils"

export function Swatch({ kind, className }: { kind: PoolType | "off" | "half"; className?: string }) {
  const look =
    kind === "off"
      ? "bg-cell-off"
      : kind === "half"
        ? "bg-[linear-gradient(315deg,var(--cell-off)_50%,var(--field)_50%)]"
        : `kind-${kind} bg-(--kind)`
  return <i aria-hidden className={cn("inline-block size-3.5 shrink-0 rounded-[4px]", look, className)} />
}
