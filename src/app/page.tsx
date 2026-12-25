import Link from "next/link"
import { Banner } from "@/components/banner"
import { PalmBackdrop, Wordmark } from "@/components/brand"
import { Legend } from "@/components/legend"
import { StaticMonths } from "@/components/months"
import { buttonVariants } from "@/components/ui/button"
import { VacationList } from "@/components/vacation-list"
import { EXAMPLE_YEAR, exampleYear } from "@/lib/example-year"
import { currentYearStockholm } from "@/lib/stockholm"

// Static page that shows the current year in the footer: refresh daily.
export const revalidate = 86400

export default function LandingPage() {
  const { months, dayMap, periods } = exampleYear()
  return (
    <div className="mx-auto max-w-[1440px]">
      <Banner className="pb-[22px] sm:pb-14">
        <PalmBackdrop className="top-14 right-10 hidden size-[520px] sm:block" />
        <div className="relative">
          <div className="flex h-16 items-center justify-between sm:h-[76px]">
            <Wordmark />
            <Link href="/sign-in" className={buttonVariants({ variant: "quiet", size: "quiet" })}>Logga in</Link>
          </div>
          <div className="grid justify-items-start gap-[18px] pt-[26px] sm:gap-[26px] sm:pt-11">
            <h1 className="max-w-[13ch] text-[42px] leading-[1.02] tracking-[-0.055em] sm:text-[64px]">Se hela årets ledighet på en gång.</h1>
            <p className="max-w-[44ch] text-[17px] leading-[1.45] sm:text-[19px]">
              Röda dagar, halvdagar och din semester i samma kalender. Du ser alltid hur många dagar du har kvar.
            </p>
            <Link href="/sign-up" className={buttonVariants({ variant: "banner", size: "lg", className: "w-full sm:w-auto" })}>Kom igång</Link>
          </div>
        </div>
      </Banner>
      <main className="grid items-start gap-9 px-5 pt-6 pb-10 sm:px-9 sm:pt-[30px] lg:grid-cols-[minmax(0,1fr)_304px] lg:gap-11">
        <section aria-label={`En kalender över ${EXAMPLE_YEAR} med röda dagar, halvdagar och fem ledigheter i olika färger.`}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 sm:mb-6">
            <p className="w-full text-[22px] font-semibold tracking-heading sm:w-auto">{EXAMPLE_YEAR}</p>
            <Legend eves halfDays />
          </div>
          <StaticMonths months={months} dayMap={dayMap} />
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
