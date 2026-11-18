import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** A plain surface card for forms inside a modal. No tint: the accent is left to the one primary button. */
export function FormCard({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div
      data-slot="form-card"
      className={cn("rounded-[14px] border border-hairline-strong bg-surface p-4 shadow-sh-1", className)}
    >
      {title && <h4 className="mb-3 text-[13px] font-semibold text-ink">{title}</h4>}
      {children}
    </div>
  )
}
