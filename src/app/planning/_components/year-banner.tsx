import type { ReactNode, Ref } from "react"
import { Banner } from "@/components/banner"
import { TopBar } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { useCopy } from "@/lib/copy/provider"

export function YearBanner({ title, detail, account, onPlan, onSave, planRef }: {
  /** See `bannerText`. */
  title: string
  detail: string | null
  account: ReactNode
  onPlan: () => void
  /** Set when there are leftover days to save. */
  onSave?: () => void
  planRef?: Ref<HTMLButtonElement>
}) {
  const copy = useCopy()
  return (
    <>
      <TopBar>{account}</TopBar>
      <Banner as="div" className="mt-0 pt-[18px] sm:mt-0 sm:py-6">
        <div className="settle grid min-h-[46px] items-center gap-[18px] md:flex md:justify-between md:gap-7">
          <h1 className="text-[28px] leading-[1.12] sm:text-[31px] sm:leading-[1.15]">
            <span className="sm:inline-block">{title}</span>
            {detail && <> <span className="sm:inline-block">{detail}</span></>}
          </h1>
          {/* The main button is first on a phone, and to the right when they stand side by side. */}
          <div className="grid gap-2 md:flex md:flex-row-reverse">
            <Button ref={planRef} variant="banner" onClick={onPlan} className="h-[54px] w-full px-[22px] md:h-[46px] md:w-auto">
              {copy.year.plan}
            </Button>
            {onSave && (
              <Button variant="quiet" onClick={onSave} className="h-[54px] w-full bg-[color-mix(in_srgb,currentColor_9%,transparent)] px-[22px] font-semibold tracking-[-0.02em] enabled:hover:bg-[color-mix(in_srgb,currentColor_15%,transparent)] md:h-[46px] md:w-auto">
                {copy.year.saveDays}
              </Button>
            )}
          </div>
        </div>
      </Banner>
    </>
  )
}
