"use client"

import { useId } from "react"
import { Switch } from "@/components/ui/switch"
import { RadioCards } from "@/components/ui/radio-cards"
import { HALF_DAY_RULE_OPTIONS } from "@/lib/planner-constants"
import type { StepProps } from "./wizard"

export function HalfDaySection({ data, onUpdate }: StepProps) {
  const id = useId()
  const enableId = `${id}-enable`
  const ruleId = `${id}-rule`
  const evesId = `${id}-eves`

  return (
    <div>
      <h2 className="mb-1 text-sm font-semibold text-ink">Halvdagar</h2>
      <p className="mb-3 text-sm text-ink-mute">
        Vissa arbetsmönster har en halvdagsregel, vilket innebär att vissa arbetsdagar räknas som halva.
      </p>

      <div className="rounded-lg border border-hairline bg-bg p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <p id={enableId} className="text-sm font-medium text-ink">Tillämpa halvdagsregel</p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-mute">
              Markera vissa arbetsdagar som halva. Vanligt i svenska kollektivavtal.
            </p>
          </div>

          <Switch
            aria-labelledby={enableId}
            checked={data.halfDaysEnabled}
            onCheckedChange={(checked) => onUpdate({ halfDaysEnabled: checked })}
            className="mt-0.5"
          />
        </div>

        {data.halfDaysEnabled && (
          <div className="mt-4 space-y-4">
            <div>
              <p id={ruleId} className="mb-1.5 text-sm font-medium text-ink">
                När gäller regeln?
              </p>
              <RadioCards
                aria-labelledby={ruleId}
                options={HALF_DAY_RULE_OPTIONS}
                value={data.halfDayRule}
                onChange={(v) => onUpdate({ halfDayRule: v })}
              />
            </div>

            <div className="rounded-lg border border-hairline bg-surface p-3.5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <p id={evesId} className="text-sm font-medium text-ink">Aftnar är hela lediga dagar</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-mute">
                    Julafton, nyårsafton och midsommarafton räknas som hela lediga dagar istället för arbetsdagar.
                  </p>
                </div>
                <Switch
                  aria-labelledby={evesId}
                  checked={data.evesAreFullDaysOff}
                  onCheckedChange={(checked) => onUpdate({ evesAreFullDaysOff: checked })}
                  className="mt-0.5"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
