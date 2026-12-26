import Link from "next/link"
import { Banner } from "@/components/banner"
import { PalmBackdrop, TopBar } from "@/components/brand"
import { Footer } from "@/components/footer"
import { buttonVariants } from "@/components/ui/button"
import { exampleYear } from "@/lib/example-year"
import { ExamplePlanner } from "./_components/example-planner"

// Static page that shows the current year in the footer: refresh daily.
export const revalidate = 86400

export default function LandingPage() {
  const { months, dayMap } = exampleYear()
  return (
    <div className="mx-auto max-w-[1440px]">
      <TopBar>
        <Link href="/sign-in" className={buttonVariants({ variant: "quiet", size: "quiet", className: "-mr-3.5" })}>Logga in</Link>
      </TopBar>
      <Banner as="section" className="mt-0 px-[22px] pt-7 pb-[22px] sm:mt-0 sm:p-10">
        <PalmBackdrop className="-right-16 -bottom-[min(150px,11.5vw)] palm-sway hidden size-[min(600px,46vw)] md:block" />
        <div className="relative grid justify-items-start gap-[18px] sm:gap-[26px]">
          <h1 className="settle max-w-[10ch] text-[42px] leading-[1.02] tracking-[-0.055em] sm:text-[64px]">Full koll på dina semesterdagar.</h1>
          <p className="settle max-w-[34ch] [--delay:50ms] text-[17px] leading-[1.45] sm:text-[19px] lg:max-w-[44ch]">
            Se hur många du har kvar, vilka du har planerat och vad du har använt dem till. Du får också förslag på när röda dagar ger dig längre ledigt.
          </p>
          <Link href="/sign-in" className={buttonVariants({ variant: "banner", size: "lg", className: "settle w-full [--delay:100ms] sm:w-auto" })}>Kom igång</Link>
        </div>
      </Banner>
      <ExamplePlanner months={months} dayMap={dayMap} />
      <Footer />
    </div>
  )
}
