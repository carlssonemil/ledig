"use client"

import { useCallback, useMemo, useState } from "react"
import Link from "next/link"
import { Legend } from "@/components/legend"
import type { Arriving } from "@/components/months"
import { Button, buttonVariants } from "@/components/ui/button"
import { VacationList } from "@/components/vacation-list"
import { YearGrid } from "@/components/year-grid"
import type { DayMap, MonthRange } from "@/lib/day-map"
import { exampleBalance, pressExampleDay } from "@/lib/example-plan"
import { derivePeriods } from "@/lib/planning-view"
import { staggered } from "@/lib/stagger"
import { daysLeftSentence } from "@/lib/year-copy"

const nothing = () => {}

/** The example year on the landing page. Visitors can plan in it, and it's forgotten when they leave. */
export function ExamplePlanner({ months, dayMap: example }: { months: MonthRange[]; dayMap: DayMap }) {
  const year = months[0].year
  const [dayMap, setDayMap] = useState(example)
  const periods = useMemo(() => derivePeriods(dayMap), [dayMap])
  const [arriving, setArriving] = useState<Arriving | null>(() => staggered(periods.flatMap((p) => p.dates), { start: 250, longest: 1000 }))

  const balance = exampleBalance(dayMap, year)
  const left = balance.normal + balance.stored + balance.extra

  const press = useCallback((date: string) => {
    setDayMap((map) => pressExampleDay(map, date))
    setArriving(null)
  }, [])

  return (
    <main className="settle grid items-start gap-9 px-5 pt-6 pb-10 sm:px-9 sm:pt-[30px] lg:grid-cols-[minmax(0,1fr)_304px] lg:gap-11 [--delay:200ms]">
      <section aria-labelledby="try">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 sm:mb-8">
          <div>
            <h2 id="try" aria-live="polite" className="text-[28px] leading-[1.15]">{daysLeftSentence(left)}</h2>
            <p className="mt-1 text-ink-mute">
              {left > 0 ? "Prova själv: tryck på dagarna du vill vara ledig. Inget sparas." : "Tryck på en planerad dag för att ta bort den, eller börja om."}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="quiet"
              className="bg-field"
              disabled={dayMap === example}
              onClick={() => {
                setDayMap(example)
                setArriving(null)
              }}
            >
              Börja om
            </Button>
            <Link href="/sign-in" className={buttonVariants({ className: "hover:brightness-95" })}>Planera ditt eget år</Link>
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
        <h2 id="example" className="mb-4 text-[22px] leading-[34px]">Ett exempel</h2>
        {periods.length > 0 ? <VacationList periods={periods} arriving={arriving} /> : <p className="text-ink-mute">Inget är planerat. Tryck på en dag i kalendern.</p>}
      </section>
    </main>
  )
}
