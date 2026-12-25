import { cn } from "@/lib/utils"

export function Switch({ checked, onChange, labelledBy }: { checked: boolean; onChange: (checked: boolean) => void; labelledBy: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={() => onChange(!checked)}
      className={cn("relative h-[30px] w-12 shrink-0 rounded-full transition-colors", checked ? "bg-ink" : "bg-cell-off")}
    >
      <span className={cn("absolute top-[3px] left-[3px] size-6 rounded-full bg-surface transition-transform", checked && "translate-x-[18px]")} />
    </button>
  )
}
