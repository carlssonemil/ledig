import Link from "next/link"
import { Banner } from "@/components/banner"
import { PalmBackdrop, TopBar } from "@/components/brand"
import { Legend } from "@/components/legend"
import { StaticMonths } from "@/components/months"
import { buttonVariants } from "@/components/ui/button"
import { VacationList } from "@/components/vacation-list"
import { EXAMPLE_YEAR, exampleYear } from "@/lib/example-year"
import { staggered } from "@/lib/stagger"
import { currentYearStockholm } from "@/lib/stockholm"

// Static page that shows the current year in the footer: refresh daily.
export const revalidate = 86400

export default function LandingPage() {
  const { months, dayMap, periods } = exampleYear()
  const arriving = staggered(periods.flatMap((p) => p.dates), { start: 250, longest: 1000 })
  return (
    <div className="mx-auto max-w-[1440px]">
      <TopBar>
        <Link href="/sign-in" className={buttonVariants({ variant: "quiet", size: "quiet", className: "-mr-3.5" })}>Logga in</Link>
      </TopBar>
      <Banner as="section" className="mt-0 px-[22px] pt-7 pb-[22px] sm:mt-0 sm:p-10">
        <PalmBackdrop className="-right-16 -bottom-[min(150px,11.5vw)] palm-sway hidden size-[min(600px,46vw)] md:block" />
        <div className="relative grid justify-items-start gap-[18px] sm:gap-[26px]">
          <h1 className="max-w-[10ch] text-[42px] leading-[1.02] tracking-[-0.055em] sm:text-[64px]">Se hela årets ledighet på en gång.</h1>
          <p className="max-w-[34ch] text-[17px] leading-[1.45] sm:text-[19px] lg:max-w-[44ch]">
            Röda dagar, halvdagar och din semester i samma kalender. Du ser alltid hur många dagar du har kvar.
          </p>
          <Link href="/sign-up" className={buttonVariants({ variant: "banner", size: "lg", className: "w-full sm:w-auto" })}>Kom igång</Link>
        </div>
      </Banner>
      <main className="grid items-start gap-9 px-5 pt-6 pb-10 sm:px-9 sm:pt-[30px] lg:grid-cols-[minmax(0,1fr)_304px] lg:gap-11">
        <section aria-label={`En kalender över ${EXAMPLE_YEAR} med röda dagar, halvdagar och fem ledigheter i olika färger.`}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 sm:mb-6">
            <p className="w-full text-[22px] font-semibold tracking-heading sm:w-auto">{EXAMPLE_YEAR}</p>
            <Legend eves halfDays />
          </div>
          <StaticMonths months={months} dayMap={dayMap} arriving={arriving} />
        </section>
        <section aria-labelledby="example">
          <h2 id="example" className="mb-4 text-[22px] leading-[34px]">Ett exempel</h2>
          <VacationList periods={periods} />
        </section>
      </main>
      <footer className="px-5 pb-8 text-[15px] text-ink-mute sm:px-9">
        © {currentYearStockholm()}{" "}
        <a href="https://emilcarlsson.se" target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">Emil Carlsson</a>
      </footer>
    </div>
  )
}
