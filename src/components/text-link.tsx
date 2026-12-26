import type { ReactNode } from "react"
import Link from "next/link"

const LINK = "underline decoration-cell-off underline-offset-4 hover:decoration-current"

/** A link inside text. */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return href.startsWith("/") ? <Link href={href} className={LINK}>{children}</Link> : <a href={href} className={LINK}>{children}</a>
}
