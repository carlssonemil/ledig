import Link from "next/link"
import { AppMockup } from "./app-mockup"
import { LegendBar } from "@/components/legend-bar"

export function LandingHero() {
  return (
    <section className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col items-center px-6 pb-10 pt-6 text-center sm:pt-10">
      <h1 className="mb-4 text-balance font-serif text-[40px] leading-[1.05] font-light tracking-[-0.03em] text-ink sm:text-[56px]">
        Hela semesteråret, <em className="text-accent-ink">på ett ställe.</em>
      </h1>
      <p className="mb-8 max-w-[44ch] text-lg text-ink-mute">
        Planera och följ dina semesterdagar i ett enda rutnät.
      </p>
      <Link
        href="/sign-up"
        className="mb-12 inline-flex h-11 items-center rounded-pill bg-accent px-6 text-[15px] font-semibold whitespace-nowrap text-on transition-opacity hover:opacity-90"
      >
        Börja planera
      </Link>

      <AppMockup />
      <div className="mt-8 max-w-full text-left">
        <LegendBar />
      </div>
    </section>
  )
}
