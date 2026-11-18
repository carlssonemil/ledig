"use client"

import { Switch } from "@/components/ui/switch"
import type { HalfDayRule } from "@/lib/holidays"
import { HalfDayRuleCards } from "./half-day-rule-cards"
import { PanelHeading, SettingsRow } from "./settings-layout"
import { WeekdayChips } from "./weekday-chips"

interface RulesSectionProps {
  halfDaysEnabled: boolean
  onHalfDaysEnabledChange: (v: boolean) => void
  halfDayRule: HalfDayRule
  onHalfDayRuleChange: (v: HalfDayRule) => void
  evesAreFullDaysOff: boolean
  onEvesAreFullDaysOffChange: (v: boolean) => void
  workingDays: number[]
  onToggleWorkingDay: (value: number) => void
}

export function RulesSection(p: RulesSectionProps) {
  return (
    <section aria-labelledby="settings-rules">
      <PanelHeading id="settings-rules" title="Regler" description="Vad som räknas som halvdag och arbetsdag." />

      <SettingsRow label="Halvdagar" labelId="settings-halfdays" hint="Räkna vissa dagar som 0,5 semesterdag">
        <Switch checked={p.halfDaysEnabled} onCheckedChange={p.onHalfDaysEnabledChange} aria-labelledby="settings-halfdays" />
      </SettingsRow>

      {p.halfDaysEnabled && (
        <>
          <div className="mb-2">
            <HalfDayRuleCards value={p.halfDayRule} onChange={p.onHalfDayRuleChange} aria-label="Regel för halvdagar" />
          </div>
          <SettingsRow label="Aftnar är hela lediga dagar" labelId="settings-eves" hint="Julafton, nyårsafton och midsommarafton">
            <Switch checked={p.evesAreFullDaysOff} onCheckedChange={p.onEvesAreFullDaysOffChange} aria-labelledby="settings-eves" />
          </SettingsRow>
        </>
      )}

      <SettingsRow label="Arbetsdagar" labelId="settings-workdays" hint="Vilka veckodagar som räknas som arbetsdagar" bordered stacked>
        <WeekdayChips value={p.workingDays} onToggle={p.onToggleWorkingDay} aria-labelledby="settings-workdays" />
      </SettingsRow>
    </section>
  )
}
