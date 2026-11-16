import Link from "next/link"
import { ArrowRight, Settings } from "lucide-react"

export function EmptySetup() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-sm text-center">
        <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-accent-soft">
          <Settings aria-hidden className="size-6 text-accent" />
        </div>
        <h1 className="mb-2 text-xl font-semibold text-ink">Slutför din konfiguration</h1>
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
