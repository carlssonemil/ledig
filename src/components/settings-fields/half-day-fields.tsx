import { useId } from "react"
import { Switch } from "@/components/ui/switch"
import { WEEKDAY_HEADINGS } from "@/lib/calendar-names"
import { dayClassName, type DayLook } from "@/lib/day-labels"
import type { HalfDayRule } from "@/lib/holidays"
import { Help, Row, Section, type FieldsProps } from "./section"

/** `red` is the red day in the example week, 1 = Monday: Ascension Day is always a Thursday, Good Friday a Friday. */
const RULES: Array<{ value: HalfDayRule; label: string; help?: string; red: number }> = [
  { value: "none", label: "Inga halvdagar", red: 4 },
  { value: "before_all", label: "Före varje röd dag", help: "Till exempel Kristi himmelsfärdsdag.", red: 4 },
  { value: "before_select", label: "Bara vissa dagar", help: "Före påsk, midsommar, jul och nyår, och valborg på en fredag.", red: 5 },
]

/** Monday to Friday as they look in the calendar: a red day, and the half-day the rule puts before it. */
function ExampleWeek({ red, half, workingDays }: { red: number; half: boolean; workingDays: number[] }) {
  const look = (day: number): DayLook => {
    if (day === red) return "off"
    if (!workingDays.includes(day)) return "weekend"
    return half && day === red - 1 ? "half" : "work"
  }
  return (
    <span aria-hidden className="grid shrink-0 grid-cols-[repeat(5,34px)] gap-1 sm:grid-cols-[repeat(5,30px)] sm:gap-[3px]">
      {[1, 2, 3, 4, 5].map((day) => (
        <span key={day} className={dayClassName(look(day), { today: false, past: false })}>{WEEKDAY_HEADINGS[day - 1][0]}</span>
      ))}
    </span>
  )
}

export function HalfDayFields({ draft, onChange }: FieldsProps) {
  const id = useId()
  return (
    <>
      <Section
        title="Halvdagar"
        help="Tar du semester en halvdag kostar det en hel dag. Andra halvdagar markerar du i kalendern."
      >
        <div role="radiogroup" aria-label="Halvdagar">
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
                  <span className="block font-medium">{rule.label}</span>
                  {rule.help && <Help>{rule.help}</Help>}
                </span>
                <ExampleWeek red={rule.red} half={rule.value !== "none"} workingDays={draft.workingDays} />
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
