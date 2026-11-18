import Link from "next/link"
import { TreePalm } from "lucide-react"

export function LandingNav() {
  return (
    <header className="mx-auto flex w-full max-w-[1100px] items-center justify-between px-6 py-6">
      <Link href="/" className="flex items-center gap-2 font-serif text-[21px] leading-none tracking-[-0.02em] text-ink">
        <TreePalm className="size-[22px] text-accent" strokeWidth={2} />
        Semester
      </Link>
      <Link href="/sign-in" className="text-sm font-medium text-ink transition-opacity hover:opacity-70">
        Logga in
      </Link>
    </header>
  )
}
