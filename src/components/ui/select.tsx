import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { inputClass } from "./text-field"

export function Select<T extends string | number>({ value, options, onChange, label, className }: {
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  onChange: (value: T) => void
  label: string
  className?: string
}) {
  return (
    <span className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(options[e.target.selectedIndex].value)}
        className={cn(inputClass, "h-[42px] w-auto appearance-none pr-8 pl-3", className)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-ink-mute" />
    </span>
  )
}
