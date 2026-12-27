"use client"

import { useCallback, useMemo, useState, type ReactNode } from "react"
import { Legend } from "@/components/legend"
import type { Arriving } from "@/components/months"
import { Button } from "@/components/ui/button"
import { VacationList } from "@/components/vacation-list"
import { YearGrid } from "@/components/year-grid"
import type { DayMap, MonthRange } from "@/lib/day-map"
import { exampleBalance, pressExampleDay } from "@/lib/example-plan"
import { derivePeriods } from "@/lib/planning-view"
import { useCopy } from "@/lib/copy/provider"
import { staggered } from "@/lib/stagger"

const nothing = () => {}

/** The example year on the landing page. Visitors can plan in it, and it's forgotten when they leave. The children are the button to the real one. */
export function ExamplePlanner({ months, dayMap: example, children }: { months: MonthRange[]; dayMap: DayMap; children: ReactNode }) {
  const year = months[0].year
  const { tryOut: say, year: sentences, example: exampleName } = useCopy()
  const [plan, setPlan] = useState(example)
  // The names are translated when they're shown, so that what a visitor has tried stays when the language changes.
  const dayMap = useMemo(
    () => Object.fromEntries(Object.entries(plan).map(([date, d]) => [date, d.plannedLabel ? { ...d, plannedLabel: exampleName(d.plannedLabel) } : d])),
    [plan, exampleName],
  )
  const periods = useMemo(() => derivePeriods(dayMap), [dayMap])
  const [arriving, setArriving] = useState<Arriving | null>(() => staggered(periods.flatMap((p) => p.dates), { start: 250, longest: 1000 }))

  const balance = exampleBalance(dayMap, year)
  const left = balance.normal + balance.stored + balance.extra

  const press = useCallback((date: string) => {
    setPlan((map) => pressExampleDay(map, date))
    setArriving(null)
  }, [])

  return (
    <main className="settle grid items-start gap-9 px-5 pt-6 pb-10 sm:px-9 sm:pt-[30px] lg:grid-cols-[minmax(0,1fr)_304px] lg:gap-11 [--delay:200ms]">
      <section aria-labelledby="try">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 sm:mb-8">
          <div>
            <h2 id="try" aria-live="polite" className="text-[28px] leading-[1.15]">{sentences.daysLeft(left)}</h2>
            <p className="mt-1 text-ink-mute">{left > 0 ? say.help : say.noneLeft}</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="quiet"
              className="bg-field"
              disabled={plan === example}
              onClick={() => {
                setPlan(example)
                setArriving(null)
              }}
            >
              {say.reset}
            </Button>
            {children}
          </div>
        </div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 sm:mb-6">
          <p className="w-full text-[22px] font-semibold tracking-heading sm:w-auto">{year}</p>
          <Legend balance={balance} used={periods.flatMap((p) => p.kinds.map((k) => k.pool))} eves halfDays />
        </div>
        {/* A made-up year has no today. */}
        <YearGrid toggles months={months} dayMap={dayMap} todayKey="" highlight={null} arriving={arriving} dimmed={false} onPickDate={press} onPointDate={nothing} />
      </section>
      <section aria-labelledby="example">
        <h2 id="example" className="mb-4 text-[22px] leading-[34px]">{say.title}</h2>
        {periods.length > 0 ? <VacationList periods={periods} arriving={arriving} /> : <p className="text-ink-mute">{say.empty}</p>}
      </section>
    </main>
  )
}
