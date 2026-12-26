"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { saveOnboardingAction } from "@/actions/onboarding"
import { TopBar } from "@/components/brand"
import { BatchFields } from "@/components/settings-fields/batch-fields"
import { HalfDayFields } from "@/components/settings-fields/half-day-fields"
import { WorkdayFields } from "@/components/settings-fields/workday-fields"
import { YearFields } from "@/components/settings-fields/year-fields"
import { Button } from "@/components/ui/button"
import { InlineError } from "@/components/ui/inline-error"
import { annualRows } from "@/lib/annual-days"
import { DEFAULT_WORKING_DAYS } from "@/lib/planner-constants"
import { isRedirecting } from "@/lib/redirecting"
import type { SettingsInput } from "@/lib/settings-check"
import { totalSentence, workSentence, yearSentence } from "@/lib/setup-copy"
import { useSubmit } from "@/lib/use-submit"
import { cn } from "@/lib/utils"
import { DayTiles } from "./day-tiles"

/** The vacation year is the calendar year until the user says otherwise. */
const start = (todayKey: string): SettingsInput => ({
  annual: annualRows(25, [], Number(todayKey.slice(0, 4)), false),
  accrualDay: 1,
  accrualMonth: 1,
  workingDays: [...DEFAULT_WORKING_DAYS],
  halfDayRule: "none",
  evesAreFullDaysOff: true,
  autoSave: true,
  autoSaveLimit: null,
  batches: [],
  removed: [],
})
const STEPS = 3

/** Nothing is saved or planned yet, so there are no lower limits. */
const NOTHING_SAVED = { pools: [], planned: [] }

export function SetupWizard({ todayKey }: { todayKey: string }) {
  const [step, setStep] = useState(1)
  /** Which way the last step went. Before the first one, the page itself arrives. */
  const [direction, setDirection] = useState<1 | -1 | null>(null)
  const [draft, setDraft] = useState(() => start(todayKey))
  const { pending, error, submit } = useSubmit()
  const heading = useRef<HTMLHeadingElement>(null)
  const shownStep = useRef(step)

  // A new step starts at the top, with focus on its heading so that it's read out.
  useEffect(() => {
    if (shownStep.current === step) return
    shownStep.current = step
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [step])

  const go = (by: 1 | -1) => {
    setDirection(by)
    setStep(step + by)
  }

  const next = () => {
    if (step < STEPS) return go(1)
    // When it works, the action moves on to the year.
    void submit(async () => {
      try {
        return (await saveOnboardingAction(draft))?.error ?? null
      } catch (e) {
        if (isRedirecting(e)) return null
        return "Det gick inte att spara. Kontrollera anslutningen och försök igen."
      }
    })
  }

  const fields = { draft, onChange: setDraft, current: NOTHING_SAVED, todayKey }
  const daysIn = (type: "stored" | "extra") => draft.batches.reduce((sum, b) => (b.poolType === type ? sum + b.dayCount : sum), 0)
  const [thisYear, later] = draft.annual.map((r) => r.days)
  const counts = { normal: thisYear, stored: daysIn("stored"), extra: daysIn("extra") }
  const total = counts.normal + counts.stored + counts.extra
  const sentence = [yearSentence(thisYear, later), workSentence(draft.workingDays), totalSentence(total)][step - 1]

  return (
    <div className="mx-auto max-w-[1440px]">
      <TopBar>
        <p className="flex items-center gap-3 text-[15px] font-medium">
          Steg {step} av {STEPS}
          <span aria-hidden className="flex gap-1">
            {Array.from({ length: STEPS }, (_, i) => (
              <i key={i} className="size-3.5 rounded-[4px] bg-field">
                <i className={cn("block size-full rounded-[4px] bg-primary transition-[scale] duration-200 ease-settle", i === 0 && "pop [--delay:150ms]", i >= step && "scale-0")} />
              </i>
            ))}
          </span>
        </p>
      </TopBar>
      <main className="mx-auto max-w-[560px] px-5 pt-[22px] pb-10 sm:px-0 sm:pt-11">
        <div key={step} className={cn(direction && "enter")} style={{ "--from-x": `${(direction ?? 0) * 20}px` } as CSSProperties}>
          <h1 ref={heading} tabIndex={-1} aria-live="polite" className={cn("mb-1.5 text-[32px] leading-[1.12] sm:mb-3.5 sm:text-[38px]", !direction && "settle")}>{sentence}</h1>
          <div className={cn(!direction && "settle [--delay:50ms]")}>
            {step === 1 && <DayTiles counts={{ normal: thisYear, stored: 0, extra: 0 }} />}
            {step === 3 && <DayTiles counts={counts} />}
            {step === 1 && <YearFields {...fields} oneNumber title="Ditt semesterår" help="Står oftast i ditt anställningsavtal." />}
            {step === 2 && (
              <>
                <WorkdayFields {...fields} title="Vilka dagar jobbar du?" help="Andra dagar kostar ingen semester." />
                <HalfDayFields {...fields} />
              </>
            )}
            {step === 3 && (
              <BatchFields
                {...fields}
                title="Har du fler dagar?"
                help="Sparade från tidigare år, eller extra från din arbetsgivare. Du kan lägga till dem senare också."
              />
            )}
          </div>
        </div>
        <div className="settle mt-[34px] grid gap-4 [--delay:100ms]">
          {error && <InlineError>{error}</InlineError>}
          <div className="flex items-center justify-between">
            {step > 1 ? <Button variant="quiet" className="-ml-3.5" disabled={pending} onClick={() => go(-1)}>Tillbaka</Button> : <span />}
            <Button pending={pending} disabled={step === 2 && draft.workingDays.length === 0} onClick={next}>
              {step === STEPS ? "Visa mitt år" : "Fortsätt"}
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
