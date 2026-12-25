import type { ReactNode, Ref } from "react"
import { Banner } from "@/components/banner"
import { Wordmark } from "@/components/brand"
import { Button } from "@/components/ui/button"
import type { NextBreak } from "@/lib/planning-view"
import { daysLeftSentence, nextSentence } from "@/lib/year-copy"

export function YearBanner({ left, next, account, onPlan, planRef }: {
  left: number
  /** null when another year than the current one is shown. */
  next: NextBreak | null
  account: ReactNode
  onPlan: () => void
  planRef?: Ref<HTMLButtonElement>
}) {
  return (
    <Banner>
      <div className="flex h-16 items-center justify-between gap-3 sm:h-[76px]">
        <Wordmark />
        {account}
      </div>
      <div className="grid min-h-[46px] items-center gap-[18px] md:flex md:justify-between md:gap-7">
        <h1 className="text-[28px] leading-[1.12] sm:text-[31px] sm:leading-[1.15]">
          <span className="sm:inline-block">{daysLeftSentence(left)}</span>
          {next && <> <span className="sm:inline-block">{nextSentence(next)}</span></>}
        </h1>
        <Button ref={planRef} variant="banner" onClick={onPlan} className="h-[54px] w-full px-[22px] md:h-[46px] md:w-auto">
          Planera semester
        </Button>
      </div>
    </Banner>
  )
}
