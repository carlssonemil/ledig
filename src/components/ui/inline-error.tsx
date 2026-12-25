import type { ReactNode } from "react"
import { TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"

/** Something is wrong: an icon and the message, in the error colour. */
export function InlineError({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="alert" className={cn("flex items-start gap-2 text-[15px] font-medium text-error", className)}>
      <TriangleAlert aria-hidden className="mt-[0.1em] size-[1.15em] shrink-0" />
      <span>{children}</span>
    </p>
  )
}
