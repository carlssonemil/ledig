import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** The soft yellow box at the top of a page. It's the page's header unless a `TopBar` is above it. */
export function Banner({ children, className, as: Tag = "header" }: { children: ReactNode; className?: string; as?: "header" | "section" | "div" }) {
  return (
    <Tag className={cn("relative mx-2 mt-2 overflow-hidden rounded-banner bg-banner px-3.5 pb-[18px] text-on-banner sm:mx-3 sm:mt-3 sm:px-6 sm:pb-7 [&_:focus-visible]:outline-on-banner", className)}>
      {children}
    </Tag>
  )
}
