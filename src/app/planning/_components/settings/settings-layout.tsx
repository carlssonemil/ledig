import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Serif heading and one-line description at the top of a settings panel. */
export function PanelHeading({ id, title, description }: { id: string; title: string; description: string }) {
  return (
    <header className="mb-4">
      <h2 id={id} className="font-serif text-2xl leading-tight font-normal tracking-[-0.02em] text-ink">
        {title}
      </h2>
      <p className="mt-1 text-sm text-ink-mute">{description}</p>
    </header>
  )
}

/** Label (and hint) on the left, control on the right. Rows after the first are separated by a hairline. */
export function SettingsRow({
  label,
  labelId,
  hint,
  hintTone = "mute",
  bordered = false,
  stacked = false,
  children,
}: {
  label: string
  labelId?: string
  hint?: string
  hintTone?: "mute" | "warn"
  bordered?: boolean
  /** Control below the label instead of at the right (wide controls such as the weekday chips). */
  stacked?: boolean
  children: ReactNode
}) {
  return (
    <div className={cn("flex gap-4 py-3", stacked ? "flex-col" : "items-center justify-between", bordered && "border-t border-hairline")}>
      <div className="min-w-0">
        <p id={labelId} className="text-sm text-ink">
          {label}
        </p>
        {hint && <p className={cn("mt-0.5 text-xs font-medium", hintTone === "warn" ? "text-warn" : "text-ink-mute")}>{hint}</p>}
      </div>
      {children}
    </div>
  )
}
