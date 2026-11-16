"use client"

import { DatePicker } from "@/components/ui/date-picker"
import { Field, FieldLabel } from "@/components/ui/field"
import { Stepper } from "@/components/ui/stepper"

interface AllocationSectionProps {
  annualDays: number
  onAnnualDaysChange: (n: number) => void
  /** Current saved value, to warn when lowering it. */
  savedAnnualDays: number
  accrualDate: string | null
  onAccrualDateChange: (iso: string | null) => void
}

export function AllocationSection({ annualDays, onAnnualDaysChange, savedAnnualDays, accrualDate, onAccrualDateChange }: AllocationSectionProps) {
  return (
    <section aria-labelledby="settings-allocation">
      <h2 id="settings-allocation" className="font-semibold text-ink">Ditt semesterår</h2>
      <p className="mt-0.5 text-sm text-ink-mute">Hur många dagar du får och när de tillkommer</p>

      <div className="mt-3 flex flex-wrap gap-4">
        <Field>
          <FieldLabel>Semesterdagar per år</FieldLabel>
          <Stepper value={annualDays} min={0} max={365} label="Semesterdagar per år" onChange={onAnnualDaysChange} />
          {annualDays < savedAnnualDays && (
            <p className="mt-1 text-xs text-warn">Att minska detta kan påverka redan planerade dagar</p>
          )}
        </Field>

        <Field>
          <FieldLabel>Startdatum</FieldLabel>
          <DatePicker
            value={accrualDate}
            onChange={onAccrualDateChange}
            placeholder="Välj startdatum"
            label="Startdatum för semesteråret"
            hideYear
          />
        </Field>
      </div>
    </section>
  )
}
