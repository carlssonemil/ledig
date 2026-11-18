import type { ReactNode } from "react"
import { TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"

/** One-line form error: warn triangle plus text, sized by the surrounding text class (text-xs / text-sm). Never red. */
export function InlineError({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="alert" className={cn("flex items-start gap-1.5 font-semibold text-warn", className)}>
      <TriangleAlert aria-hidden className="mt-[0.12em] size-[1.1em] shrink-0" />
      <span>{children}</span>
    </p>
  )
}
