import { Banner } from "@/components/banner"
import { TopBar } from "@/components/brand"
import { MonthDays, MONTHS_GRID } from "@/components/months"
import { buildMonths, passedMonths } from "@/lib/planning-utils"
import { todayStockholm } from "@/lib/stockholm"

const BLOCK = "rounded-sm bg-field"

/** The year screen without content, so that nothing moves when the page arrives. Which year it will be isn't known here: this one is the most likely. */
export default function Loading() {
  const today = todayStockholm()
  const months = buildMonths(Number(today.slice(0, 4)), "calendar", { month: 1, day: 1 })
  const passed = passedMonths(months, today)
  return (
    <div className="mx-auto max-w-[1440px]" aria-busy="true">
      <TopBar />
      <Banner as="div" className="mt-0 pt-[18px] sm:mt-0 sm:py-6">
        <div className="h-[134px] md:h-[46px]" />
      </Banner>
      <div className="grid animate-pulse items-start gap-9 px-5 pt-6 sm:px-9 sm:pt-[30px] lg:grid-cols-[minmax(0,1fr)_304px] lg:gap-11">
        <div>
          <div className={`mb-2 h-9 w-24 sm:mb-6 ${BLOCK}`} />
          <div className={`mb-5 h-12 sm:hidden ${BLOCK}`} />
          <div className={MONTHS_GRID}>
            {passed > 0 && <div className={`h-12 sm:hidden ${BLOCK}`} />}
            {months.map((range, i) => (
              <div key={range.month} className={i < passed ? "max-sm:hidden" : undefined}>
                <div className={`mb-2 h-6 w-20 sm:h-5 sm:w-16 ${BLOCK}`} />
                <MonthDays range={range}>{() => <span className="day" />}</MonthDays>
              </div>
            ))}
          </div>
        </div>
        <div className={`h-9 w-32 ${BLOCK}`} />
      </div>
    </div>
  )
}
