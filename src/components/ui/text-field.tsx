import { useId, type ComponentProps } from "react"
import { cn } from "@/lib/utils"

/** What inputs and selects look like. */
export const inputClass = "h-[46px] w-full min-w-0 rounded-md bg-field px-3.5 placeholder:text-ink-mute placeholder:opacity-100"

/** An input with its label above and an optional hint below. */
export function TextField({ label, hint, className, ...props }: ComponentProps<"input"> & { label: string; hint?: string }) {
  const id = useId()
  return (
    <div className="grid gap-[7px]">
      <label htmlFor={id} className="text-[15px] font-medium">{label}</label>
      <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={cn(inputClass, className)} {...props} />
      {hint && <p id={`${id}-hint`} className="text-sm text-ink-mute">{hint}</p>}
    </div>
  )
}
