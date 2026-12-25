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
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(options[e.target.selectedIndex].value)}
      className={cn(inputClass, "h-[42px] w-auto px-2.5", className)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  )
}
