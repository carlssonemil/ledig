"use client"

import { StepShell } from "./step-shell"
import { HalfDaySection } from "./step-half-day"
import { WorkingDaysSection } from "./step-working-pattern"
import type { StepProps } from "./wizard"

export function StepRules({ data, onUpdate }: StepProps) {
  return (
    <StepShell title="Dina regler" description="Så räknar vi dina dagar. Det går att ändra senare i inställningar.">
      <div className="space-y-8">
        <HalfDaySection data={data} onUpdate={onUpdate} />
        <WorkingDaysSection data={data} onUpdate={onUpdate} />
      </div>
    </StepShell>
  )
}
