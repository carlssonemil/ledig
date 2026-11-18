import Link from "next/link"
import { ArrowRight } from "lucide-react"

export function EmptySetup() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-sm text-center">
        <h1 className="mb-2 font-serif text-[32px] leading-[1.1] font-normal tracking-[-0.025em] text-ink">Slutför din konfiguration</h1>
        <p className="mb-6 text-sm leading-relaxed text-ink-mute">
          Slutför introduktionen för att ställa in dina semesterdagar, arbetsmönster och
          sparade dagar. Det tar bara en minut.
        </p>
        <Link
          href="/onboarding"
          className="inline-flex items-center gap-2 rounded-pill bg-accent px-6 py-2.5 text-sm font-medium text-on shadow-sh-1 outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Slutför konfigurationen
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </div>
    </div>
  )
}
