import { useId } from "react"
import { Switch } from "@/components/ui/switch"
import type { HalfDayRule } from "@/lib/holidays"
import { Help, Row, Section, type FieldsProps } from "./section"

const RULES: Array<{ value: HalfDayRule; label: string; help?: string }> = [
  { value: "none", label: "Inga halvdagar" },
  { value: "before_all", label: "Före varje röd dag", help: "Till exempel dagen före Kristi himmelsfärdsdag." },
  {
    value: "before_select",
    label: "Bara vissa dagar",
    help: "Skärtorsdagen, valborg när den är en fredag, och före jul, nyår och midsommar.",
  },
]

export function HalfDayFields({ draft, onChange }: FieldsProps) {
  const id = useId()
  return (
    <>
      <Section
        title="Halvdagar"
        help="Visas i kalendern så att du minns dem. Tar du semester en halvdag kostar det en hel dag. Andra halvdagar markerar du genom att trycka på dagen i kalendern."
      >
        <div role="radiogroup" aria-label="Halvdagar">
          {RULES.map((rule) => (
            <label key={rule.value} className="flex cursor-pointer items-start gap-3.5 border-hairline py-3 [&+&]:border-t">
              <input
                type="radio"
                name={`${id}-rule`}
                checked={draft.halfDayRule === rule.value}
                onChange={() => onChange({ ...draft, halfDayRule: rule.value })}
                className="size-[22px] shrink-0 cursor-pointer appearance-none rounded-full border-2 border-cell-off transition-[border-width] checked:border-[7px] checked:border-ink"
              />
              <span>
                <span className="block font-medium">{rule.label}</span>
                {rule.help && <Help>{rule.help}</Help>}
              </span>
            </label>
          ))}
        </div>
      </Section>
      <Section title="Aftnar">
        <Row>
          <div>
            <p id={`${id}-eves`} className="font-medium">Lediga utan semester</p>
            <Help>Midsommarafton, julafton och nyårsafton. Jobbar du någon av dem, eller en annan ledig dag? Tryck på den i kalendern.</Help>
          </div>
          <Switch
            labelledBy={`${id}-eves`}
            checked={draft.evesAreFullDaysOff}
            onChange={(evesAreFullDaysOff) => onChange({ ...draft, evesAreFullDaysOff })}
          />
        </Row>
      </Section>
    </>
  )
}
