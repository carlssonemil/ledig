import { useId } from "react"
import { Switch } from "@/components/ui/switch"
import { useCopy } from "@/lib/copy/provider"
import { dayClassName, weekdayInitial, type DayLook } from "@/lib/day-labels"
import type { HalfDayRule } from "@/lib/holidays"
import { Help, Row, Section, type FieldsProps } from "./section"

/** `red` is the red day in the example week, 1 = Monday: Ascension Day is always a Thursday, Good Friday a Friday. */
const RULES: Array<{ value: HalfDayRule; red: number }> = [
  { value: "none", red: 4 },
  { value: "before_all", red: 4 },
  { value: "before_select", red: 5 },
]

/** Monday to Friday as they look in the calendar: a red day, and the half-day the rule puts before it. */
function ExampleWeek({ red, half, workingDays }: { red: number; half: boolean; workingDays: number[] }) {
  const copy = useCopy()
  const look = (day: number): DayLook => {
    if (day === red) return "off"
    if (!workingDays.includes(day)) return "weekend"
    return half && day === red - 1 ? "half" : "work"
  }
  return (
    <span aria-hidden className="grid shrink-0 grid-cols-[repeat(5,34px)] gap-1 sm:grid-cols-[repeat(5,30px)] sm:gap-[3px]">
      {[1, 2, 3, 4, 5].map((day) => (
        <span key={day} className={dayClassName(look(day), { today: false, past: false })}>{weekdayInitial(copy, day)}</span>
      ))}
    </span>
  )
}

export function HalfDayFields({ draft, onChange }: FieldsProps) {
  const say = useCopy().settings
  const id = useId()
  return (
    <>
      <Section title={say.halfDays} help={say.halfDaysHelp}>
        <div role="radiogroup" aria-label={say.halfDays}>
          {RULES.map((rule) => (
            <label key={rule.value} className="flex cursor-pointer items-start gap-3.5 sm:items-center border-hairline py-3 [&+&]:border-t">
              <input
                type="radio"
                name={`${id}-rule`}
                checked={draft.halfDayRule === rule.value}
                onChange={() => onChange({ ...draft, halfDayRule: rule.value })}
                className="size-[22px] shrink-0 cursor-pointer appearance-none rounded-full border-2 border-cell-off transition-[border-width] checked:border-[7px] checked:border-ink"
              />
              {/* The week is below the text on a phone, and beside it when there is room. */}
              <span className="grid min-w-0 flex-1 gap-2.5 sm:flex sm:items-center sm:justify-between sm:gap-4">
                <span>
                  <span className="block font-medium">{say.halfDayRules[rule.value].label}</span>
                  {say.halfDayRules[rule.value].help && <Help>{say.halfDayRules[rule.value].help}</Help>}
                </span>
                <ExampleWeek red={rule.red} half={rule.value !== "none"} workingDays={draft.workingDays} />
              </span>
            </label>
          ))}
        </div>
      </Section>
      <Section title={say.eves}>
        <Row>
          <div>
            <p id={`${id}-eves`} className="font-medium">{say.evesOff}</p>
            <Help>{say.evesHelp}</Help>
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
