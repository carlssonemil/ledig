import { InlineError } from "@/components/ui/inline-error"
import { DOW_FULL } from "@/lib/calendar-names"
import { WEEKDAYS } from "@/lib/planner-constants"
import { Section, type FieldsProps } from "./section"

export function WorkdayFields({ draft, onChange, title, help }: FieldsProps & { title: string; help?: string }) {
  const toggle = (day: number) =>
    onChange({
      ...draft,
      workingDays: draft.workingDays.includes(day) ? draft.workingDays.filter((d) => d !== day) : [...draft.workingDays, day],
    })
  return (
    <Section title={title} help={help}>
      <div role="group" aria-label="Arbetsdagar" className="mt-3 grid max-w-[400px] grid-cols-7 gap-1.5">
        {WEEKDAYS.map((day) => (
          <button
            key={day}
            type="button"
            aria-label={DOW_FULL[day].toLowerCase()}
            aria-pressed={draft.workingDays.includes(day)}
            onClick={() => toggle(day)}
            className="aspect-square rounded-[18%] bg-field font-medium text-ink-mute transition-colors aria-pressed:bg-ink aria-pressed:text-bg"
          >
            {DOW_FULL[day][0]}
          </button>
        ))}
      </div>
      {draft.workingDays.length === 0 && <InlineError className="mt-3">Välj minst en dag.</InlineError>}
    </Section>
  )
}
