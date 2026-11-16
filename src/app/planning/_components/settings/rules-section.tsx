"use client"

import { CheckSquare, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { RadioCards } from "@/components/ui/radio-cards"
import { Switch } from "@/components/ui/switch"
import type { HalfDayRule } from "@/lib/holidays"
import { HALF_DAY_RULE_OPTIONS, WEEKDAYS } from "@/lib/planner-constants"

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
    <section aria-labelledby="settings-rules" className="space-y-6">
      <h2 id="settings-rules" className="font-semibold text-ink">Dina regler</h2>

      <div className="rounded-lg border border-hairline bg-bg-sunk p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 id="settings-halfdays" className="text-sm font-semibold text-ink">Halvdagar</h3>
            <p className="mt-0.5 text-sm text-ink-mute">Använd en regel för vilka dagar som räknas som halvdagar</p>
          </div>
          <Switch checked={p.halfDaysEnabled} onCheckedChange={p.onHalfDaysEnabledChange} aria-labelledby="settings-halfdays" />
        </div>
        {p.halfDaysEnabled && (
          <div className="mt-4 space-y-3">
            <RadioCards options={HALF_DAY_RULE_OPTIONS} value={p.halfDayRule} onChange={p.onHalfDayRuleChange} aria-label="Regel för halvdagar" />
            <div className="flex items-start justify-between gap-4 rounded-lg border border-hairline bg-surface px-3.5 py-3">
              <div className="flex-1">
                <p id="settings-eves" className="text-sm font-medium text-ink">Aftnar är hela lediga dagar</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-mute">
                  Julafton, nyårsafton och midsommarafton behandlas som hela lediga dagar.
                </p>
              </div>
              <Switch
                checked={p.evesAreFullDaysOff}
                onCheckedChange={p.onEvesAreFullDaysOffChange}
                aria-labelledby="settings-eves"
                className="mt-0.5"
              />
            </div>
          </div>
        )}
      </div>

      <div>
        <h3 id="settings-workdays" className="text-sm font-semibold text-ink">Arbetsdagar</h3>
        <p className="mt-0.5 text-sm text-ink-mute">Vilka veckodagar som räknas som arbetsdagar</p>
        <div role="group" aria-labelledby="settings-workdays" className="mt-3 flex flex-wrap gap-2">
          {WEEKDAYS.map(({ value, label }) => {
            const active = p.workingDays.includes(value)
            return (
              <Button
                key={value}
                variant="toggle"
                rounded="pill"
                aria-pressed={active}
                onClick={() => p.onToggleWorkingDay(value)}
                className="h-auto gap-1.5 px-3.5 py-1.5"
              >
                {active ? <CheckSquare aria-hidden className="size-4" /> : <Square aria-hidden className="size-4 text-ink-mute/40" />}
                {label}
              </Button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
