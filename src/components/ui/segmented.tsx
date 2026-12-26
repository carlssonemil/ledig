import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** A few choices side by side, one of them on. */
export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T
  options: ReadonlyArray<{ value: T; label: string; icon?: ReactNode }>
  onChange: (value: T) => void
  label: string
}) {
  const chosen = options.findIndex((o) => o.value === value)
  return (
    <div role="group" aria-label={label} className="relative grid auto-cols-fr grid-flow-col rounded-md bg-field p-[3px]">
      {chosen >= 0 && (
        <span
          aria-hidden
          className="absolute inset-y-[3px] left-[3px] rounded-[9px] bg-(--segment-on) shadow-[0_1px_3px_rgb(0_0_0/0.14)] transition-[translate] duration-200 ease-settle"
          style={{ width: `calc((100% - 6px) / ${options.length})`, translate: `${chosen * 100}% 0` }}
        />
      )}
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "relative flex h-[38px] items-center justify-center gap-1.5 rounded-[9px] px-2 text-[15px] font-medium text-ink-mute transition-colors [&_svg]:size-4 [&_svg]:shrink-0",
            "aria-pressed:text-ink",
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}
