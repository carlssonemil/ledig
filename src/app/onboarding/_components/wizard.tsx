"use client"

import { useEffect, useRef, useState } from "react"
import { saveOnboardingAction } from "@/actions/onboarding"
import { Wordmark } from "@/components/brand"
import { BatchFields } from "@/components/settings-fields/batch-fields"
import { HalfDayFields } from "@/components/settings-fields/half-day-fields"
import { WorkdayFields } from "@/components/settings-fields/workday-fields"
import { YearFields } from "@/components/settings-fields/year-fields"
import { Button } from "@/components/ui/button"
import { InlineError } from "@/components/ui/inline-error"
import { DEFAULT_WORKING_DAYS } from "@/lib/planner-constants"
import { isRedirecting } from "@/lib/redirecting"
import type { SettingsInput } from "@/lib/settings-check"
import { totalSentence, workSentence, yearSentence } from "@/lib/setup-copy"
import { useSubmit } from "@/lib/use-submit"
import { cn } from "@/lib/utils"

const START: SettingsInput = {
  annualDays: 25,
  accrualDay: 1,
  accrualMonth: 1,
  workingDays: [...DEFAULT_WORKING_DAYS],
  halfDayRule: "none",
  evesAreFullDaysOff: true,
  batches: [],
  removed: [],
}
const STEPS = 3

/** Nothing is saved or planned yet, so there are no lower limits. */
const NOTHING_SAVED = { annualDays: 0, pools: [], planned: [] }

export function SetupWizard({ todayKey }: { todayKey: string }) {
  const [step, setStep] = useState(1)
  const [draft, setDraft] = useState(START)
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

  const next = () => {
    if (step < STEPS) return setStep(step + 1)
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
  const total = draft.annualDays + draft.batches.reduce((sum, b) => sum + b.dayCount, 0)
  const sentence = [yearSentence(draft.annualDays), workSentence(draft.workingDays), totalSentence(total)][step - 1]

  return (
    <div className="mx-auto max-w-[1440px]">
      <header className="mx-2 mt-2 flex h-16 items-center justify-between px-3.5 sm:mx-3 sm:mt-3 sm:h-[76px] sm:px-6">
        <Wordmark />
        <p className="flex items-center gap-3 text-[15px] font-medium">
          Steg {step} av {STEPS}
          <span aria-hidden className="flex gap-1">
            {Array.from({ length: STEPS }, (_, i) => (
              <i key={i} className={cn("size-3.5 rounded-[4px]", i < step ? "bg-primary" : "bg-field")} />
            ))}
          </span>
        </p>
      </header>
      <main className="mx-auto max-w-[560px] px-5 pt-[22px] pb-10 sm:px-0 sm:pt-11">
        <h1 ref={heading} tabIndex={-1} aria-live="polite" className="mb-1.5 text-[32px] leading-[1.12] sm:mb-3.5 sm:text-[38px]">{sentence}</h1>
        {step === 1 && <YearFields {...fields} title="Ditt semesterår" help="Står oftast i ditt anställningsavtal." />}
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
        <div className="mt-[34px] grid gap-4">
          {error && <InlineError>{error}</InlineError>}
          <div className="flex items-center justify-between">
            {step > 1 ? <Button variant="quiet" className="-ml-3.5" disabled={pending} onClick={() => setStep(step - 1)}>Tillbaka</Button> : <span />}
            <Button disabled={pending || (step === 2 && draft.workingDays.length === 0)} onClick={next}>
              {pending ? "Sparar…" : step === STEPS ? "Visa mitt år" : "Fortsätt"}
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
