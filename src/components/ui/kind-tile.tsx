import { Check } from "lucide-react"
import { useCopy } from "@/lib/copy/provider"
import type { PoolType } from "@/lib/day-map"
import { cn } from "@/lib/utils"

/** One kind of vacation day with a ticked box when it's in use. `faded` makes an unticked tile look switched off. */
export function KindTile({ pool, detail, checked, disabled, faded, onClick }: {
  pool: PoolType
  detail: string
  checked: boolean
  disabled?: boolean
  faded?: boolean
  onClick: () => void
}) {
  const { kinds } = useCopy()
  const off = faded && !checked
  return (
    <button
      type="button"
      aria-pressed={checked}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        `kind-${pool} grid justify-items-start gap-0.5 rounded-md px-2 py-2.5 text-left text-sm leading-tight font-medium transition-[background-color,color,box-shadow] disabled:opacity-35 sm:px-3`,
        checked
          ? "bg-[color-mix(in_srgb,var(--kind)_24%,var(--surface))] shadow-[inset_0_0_0_2px_var(--kind)]"
          : off
            ? "text-ink-mute shadow-[inset_0_0_0_1px_var(--hairline)]"
            : "bg-field",
      )}
    >
      <span className="flex items-center gap-1.5">
        <span
          className={cn(
            "grid size-[18px] shrink-0 place-items-center rounded-[5px] transition-[background-color,box-shadow]",
            off ? "shadow-[inset_0_0_0_2px_var(--cell-off)]" : "bg-(--kind) text-(--on-kind)",
          )}
        >
          <Check
            aria-hidden
            strokeWidth={3.5}
            className={cn("size-[13px] transition-[opacity,scale] ease-settle", !checked && "scale-[0.6] opacity-0")}
          />
        </span>
        {kinds[pool].title}
      </span>
      <span className={cn("pl-6 text-xs font-normal whitespace-nowrap", checked ? "text-ink" : "text-ink-mute")}>{detail}</span>
    </button>
  )
}
