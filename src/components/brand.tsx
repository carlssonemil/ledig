import { TreePalm } from "lucide-react"
import Link from "next/link"

export function Wordmark({ href }: { href?: string }) {
  const mark = (
    <>
      <TreePalm aria-hidden className="size-[26px]" />
      Ledig
    </>
  )
  const className = "flex items-center gap-2 text-[23px] font-semibold tracking-[-0.05em]"
  return href ? (
    <Link href={href} aria-label="Ledig, till startsidan" className={className}>{mark}</Link>
  ) : (
    <span className={className}>{mark}</span>
  )
}

/** The big faint palm in the banner of the public pages. */
export function PalmBackdrop({ className }: { className?: string }) {
  return <TreePalm aria-hidden strokeWidth={1.1} className={`pointer-events-none absolute opacity-13 dark:text-primary ${className ?? ""}`} />
}
