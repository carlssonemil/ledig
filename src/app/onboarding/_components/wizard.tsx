"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { ArrowLeft, ArrowRight, TreePalm } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { saveOnboardingAction, type OnboardingData } from "@/actions/onboarding"
import { DEFAULT_WORKING_DAYS } from "@/lib/planner-constants"
import { StepBasics } from "./step-basics"
import { StepRules } from "./step-rules"
import { StepCarryover, type CarryoverHandle } from "./step-carryover"
import { InlineError } from "@/components/ui/inline-error"

/** A carry-over batch as edited in the wizard: the server shape plus a client-only list key. */
export type WizardBatch = OnboardingData["storedBatches"][number] & { id: string }

export interface WizardBatches {
  storedBatches: WizardBatch[]
  extraBatches: WizardBatch[]
}

export type WizardData = Omit<OnboardingData, keyof WizardBatches> & WizardBatches

export interface StepProps {
  data: WizardData
  onUpdate: (partial: Partial<WizardData>) => void
}

const TOTAL_STEPS = 3

function ProgressDots({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="flex items-center gap-1.5"
        role="progressbar"
        aria-label="Steg i uppsättningen"
        aria-valuenow={current}
        aria-valuemin={1}
        aria-valuemax={TOTAL_STEPS}
        aria-valuetext={`Steg ${current} av ${TOTAL_STEPS}`}
      >
        {Array.from({ length: TOTAL_STEPS }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className={cn("h-1.5 rounded-full transition-all", i + 1 === current ? "w-6 bg-accent" : "w-1.5 bg-hairline-strong")}
          />
        ))}
      </div>
      <span aria-hidden className="text-xs text-ink-mute">{current} av {TOTAL_STEPS}</span>
    </div>
  )
}

const initialData: WizardData = {
  annualDays: 25,
  accrualDay: 1,
  accrualMonth: 1,
  workingDays: [...DEFAULT_WORKING_DAYS],
  halfDaysEnabled: false,
  halfDayRule: "before_all",
  evesAreFullDaysOff: false,
  storedBatches: [],
  extraBatches: [],
}

const stripIds = (batches: WizardBatch[]) =>
  batches.map(({ label, count, expiryDate }) => ({ label, count, expiryDate }))

export function OnboardingWizard() {
  const [step, setStep] = useState(1)
  const [data, setData] = useState<WizardData>(initialData)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const mainRef = useRef<HTMLElement>(null)
  const carryoverRef = useRef<CarryoverHandle>(null)
  const firstRender = useRef(true)

  // New step: back to the top and let screen readers announce the new heading.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo(0, 0)
    mainRef.current?.querySelector("h1")?.focus({ preventScroll: true })
  }, [step])

  const update = (partial: Partial<WizardData>) => setData((d) => ({ ...d, ...partial }))

  const goTo = (next: number) => {
    setError(null)
    setStep(Math.min(Math.max(next, 1), TOTAL_STEPS))
  }

  const finish = (batches: WizardBatches) => {
    setError(null)
    startTransition(async () => {
      try {
        const result = (await saveOnboardingAction({
          annualDays: data.annualDays,
          accrualDay: data.accrualDay,
          accrualMonth: data.accrualMonth,
          workingDays: data.workingDays,
          halfDaysEnabled: data.halfDaysEnabled,
          halfDayRule: data.halfDayRule,
          evesAreFullDaysOff: data.halfDaysEnabled && data.evesAreFullDaysOff,
          storedBatches: stripIds(batches.storedBatches),
          extraBatches: stripIds(batches.extraBatches),
        })) as { error?: string } | void
        if (result && result.error) setError(result.error)
        // On success the action redirects to /planning.
      } catch {
        setError("Det gick inte att spara dina inställningar. Kontrollera anslutningen och försök igen.")
      }
    })
  }

  const isLast = step === TOTAL_STEPS
  const hasBatches = data.storedBatches.length + data.extraBatches.length > 0

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <header className="flex items-center justify-between px-6 py-5 sm:px-9">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <TreePalm aria-hidden className="size-5 text-accent" strokeWidth={2} />
          Semester
        </div>
        <ProgressDots current={step} />
      </header>

      <main ref={mainRef} className="flex flex-1 items-start justify-center px-6 pt-8 pb-6 sm:pt-16">
        <div className="w-full max-w-[520px]">
          {step === 1 && <StepBasics data={data} onUpdate={update} />}
          {step === 2 && <StepRules data={data} onUpdate={update} />}
          {step === 3 && <StepCarryover ref={carryoverRef} data={data} onUpdate={update} />}
          {error && (
            <InlineError className="mt-6 text-sm">
              {error}
            </InlineError>
          )}
        </div>
      </main>

      <footer className="flex items-center justify-between px-6 py-5 sm:px-9">
        <div className="min-w-24">
          {step > 1 && (
            <Button variant="ghost" size="sm" onClick={() => goTo(step - 1)} disabled={isPending}>
              <ArrowLeft aria-hidden className="size-4" />
              Tillbaka
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isLast && !hasBatches && (
            <Button
              variant="ghost"
              onClick={() => finish({ storedBatches: [], extraBatches: [] })}
              disabled={isPending}
            >
              Hoppa över
            </Button>
          )}
          <Button
            onClick={isLast ? () => finish(carryoverRef.current?.collect() ?? data) : () => goTo(step + 1)}
            disabled={isPending || (step === 2 && data.workingDays.length === 0)}
            rounded="pill"
            size="lg"
            className="px-5"
          >
            {isPending ? "Sparar…" : isLast ? "Klar" : <>Fortsätt<ArrowRight aria-hidden className="size-4" /></>}
          </Button>
        </div>
      </footer>
    </div>
  )
}
