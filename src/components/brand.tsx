import type { ReactNode } from "react"
import Link from "next/link"
import { TreePalm } from "lucide-react"
import { cn } from "@/lib/utils"

/** The top of a page: the logo, which leads to the landing page, and something to the right. The palm sits on a yellow tile, like the icon in the browser tab. */
export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="flex h-16 items-center justify-between gap-3 px-[22px] sm:h-[76px] sm:px-9">
      <Link href="/" className="flex items-center gap-2.5 rounded-[10px] text-[23px] font-semibold tracking-[-0.05em]">
        <span aria-hidden className="grid size-9 place-items-center rounded-[10px] bg-primary text-on-primary">
          <TreePalm className="size-6" />
        </span>
        Ledig
      </Link>
      {children}
    </header>
  )
}

/** The big yellow palm in the banner of the public pages, cut off by the banner's edges. */
export function PalmBackdrop({ className }: { className?: string }) {
  return <TreePalm aria-hidden strokeWidth={1.1} className={cn("palm pointer-events-none absolute text-primary dark:opacity-35", className)} />
}
