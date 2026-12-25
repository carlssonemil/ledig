import { Banner } from "@/components/banner"
import { Wordmark } from "@/components/brand"
import { MonthDays, MONTHS_GRID } from "@/components/months"

// Any year will do: only the shape matters.
const MONTHS = Array.from({ length: 12 }, (_, month) => ({ year: 2027, month }))
const BLOCK = "rounded-sm bg-field"

/** The year screen without content, so that nothing moves when the page arrives. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-[1440px]" aria-busy="true">
      <Banner>
        <div className="flex h-16 items-center sm:h-[76px]"><Wordmark /></div>
        <div className="h-[134px] md:h-[46px]" />
      </Banner>
      <div className="grid animate-pulse items-start gap-9 px-5 pt-6 sm:px-9 sm:pt-[30px] lg:grid-cols-[minmax(0,1fr)_304px] lg:gap-11">
        <div>
          <div className={`mb-6 h-9 w-24 ${BLOCK}`} />
          <div className={MONTHS_GRID}>
            {MONTHS.map((range) => (
              <div key={range.month}>
                <div className={`mb-2 h-5 w-16 ${BLOCK}`} />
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
