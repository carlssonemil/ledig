"use client"

import { DatePicker } from "@/components/ui/date-picker"
import { Stepper } from "@/components/ui/stepper"
import { PanelHeading, SettingsRow } from "./settings-layout"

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
      <PanelHeading id="settings-allocation" title="Ditt semesterår" description="Hur många dagar du får och när de tillkommer." />
      <SettingsRow
        label="Semesterdagar per år"
        hint={annualDays < savedAnnualDays ? "Att minska detta kan påverka redan planerade dagar" : undefined}
        hintTone="warn"
      >
        <Stepper value={annualDays} min={0} max={365} label="Semesterdagar per år" onChange={onAnnualDaysChange} />
      </SettingsRow>
      <SettingsRow label="Startdatum" hint="När nya dagar tillkommer" bordered>
        <DatePicker
          value={accrualDate}
          onChange={onAccrualDateChange}
          placeholder="Välj startdatum"
          label="Startdatum för semesteråret"
          hideYear
          className="w-40"
        />
      </SettingsRow>
    </section>
  )
}
