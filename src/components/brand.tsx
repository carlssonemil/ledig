import type { ReactNode } from "react"
import { TreePalm } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

/** The palm and the name. On a plain background the palm sits on a yellow tile, like the icon in the browser tab. */
export function Wordmark({ href, tile }: { href?: string; tile?: boolean }) {
  const mark = (
    <>
      {tile ? (
        <span aria-hidden className="grid size-9 place-items-center rounded-[10px] bg-primary text-on-primary">
          <TreePalm className="size-6" />
        </span>
      ) : (
        <TreePalm aria-hidden className="size-[26px]" />
      )}
      Ledig
    </>
  )
  const className = cn("flex items-center text-[23px] font-semibold tracking-[-0.05em]", tile ? "gap-2.5" : "gap-2")
  return href ? (
    <Link href={href} aria-label="Ledig, till startsidan" className={className}>{mark}</Link>
  ) : (
    <span className={className}>{mark}</span>
  )
}

/** The top of every page inside the app: the logo, and something to the right. */
export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="flex h-16 items-center justify-between gap-3 px-[22px] sm:h-[76px] sm:px-9">
      <Wordmark tile />
      {children}
    </header>
  )
}

/** The big faint palm in the banner of the public pages. */
export function PalmBackdrop({ className }: { className?: string }) {
  return <TreePalm aria-hidden strokeWidth={1.1} className={`pointer-events-none absolute opacity-13 dark:text-primary ${className ?? ""}`} />
}
