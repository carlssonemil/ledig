import type { ReactNode, Ref } from "react"
import { Banner } from "@/components/banner"
import { TopBar } from "@/components/brand"
import { Button } from "@/components/ui/button"

export function YearBanner({ title, detail, account, onPlan, planRef }: {
  /** See `bannerText`. */
  title: string
  detail: string | null
  account: ReactNode
  onPlan: () => void
  planRef?: Ref<HTMLButtonElement>
}) {
  return (
    <>
      <TopBar>{account}</TopBar>
      <Banner as="div" className="mt-0 pt-[18px] sm:mt-0 sm:py-6">
        <div className="settle grid min-h-[46px] items-center gap-[18px] md:flex md:justify-between md:gap-7">
          <h1 className="text-[28px] leading-[1.12] sm:text-[31px] sm:leading-[1.15]">
            <span className="sm:inline-block">{title}</span>
            {detail && <> <span className="sm:inline-block">{detail}</span></>}
          </h1>
          <Button ref={planRef} variant="banner" onClick={onPlan} className="h-[54px] w-full px-[22px] md:h-[46px] md:w-auto">
            Planera semester
          </Button>
        </div>
      </Banner>
    </>
  )
}
