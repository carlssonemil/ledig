import type { ReactNode } from "react"
import { TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"

/** A bordered warning (never red): bold title, then the explanation. Goes through `--warn` like every error. */
export function Alert({ title, children, className }: { title: string; children?: ReactNode; className?: string }) {
  return (
    <div
      role="alert"
      data-slot="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-md border border-warn/45 bg-[color-mix(in_srgb,var(--warn)_11%,var(--surface))] px-3.5 py-3 text-warn",
        className,
      )}
    >
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        {children && <div className="mt-0.5 text-[13px] leading-snug font-medium text-ink">{children}</div>}
      </div>
    </div>
  )
}
