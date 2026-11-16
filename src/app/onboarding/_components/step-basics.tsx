"use client"

import { StepShell } from "./step-shell"
import { Stepper } from "@/components/ui/stepper"
import { DatePicker } from "@/components/ui/date-picker"
import { accrualToIso, isoToAccrual } from "@/lib/planner-constants"
import type { StepProps } from "./wizard"

export function StepBasics({ data, onUpdate }: StepProps) {
  const handleAccrualChange = (iso: string | null) => {
    if (!iso) return
    const { day, month } = isoToAccrual(iso)
    onUpdate({ accrualDay: day, accrualMonth: month })
  }

  const isLeapDay = data.accrualMonth === 2 && data.accrualDay === 29

  return (
    <StepShell
      title="Ditt semesterår"
      description="Hur många semesterdagar har du, och när får du dem? Svenska röda dagar hämtas automatiskt."
    >
      <div className="flex flex-wrap gap-x-10 gap-y-6">
        <div>
          <p className="mb-2.5 text-sm font-medium text-ink">Semesterdagar per år</p>
          <Stepper
            label="Semesterdagar per år"
            value={data.annualDays}
            min={1}
            max={60}
            onChange={(v) => onUpdate({ annualDays: v })}
          />
        </div>

        <div>
          <p className="mb-2.5 text-sm font-medium text-ink">Semesteråret börjar</p>
          <DatePicker
            label="Semesteråret börjar"
            value={accrualToIso(data.accrualDay, data.accrualMonth)}
            onChange={handleAccrualChange}
            hideYear
          />
          <p className="mt-1.5 text-xs text-ink-mute">
            När du får dina semesterdagar varje år.
            {isLeapDay && " Under år utan skottdag räknas 29 februari som 28 februari."}
          </p>
        </div>
      </div>
    </StepShell>
  )
}
