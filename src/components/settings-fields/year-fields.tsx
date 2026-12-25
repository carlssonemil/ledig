import { NumberField } from "@/components/ui/number-field"
import { Select } from "@/components/ui/select"
import { MONTH_NAMES } from "@/lib/calendar-names"
import { lowestAllowedAnnualDays } from "@/lib/settings-check"
import { changeStart, daysInAnyYear } from "@/lib/settings-draft"
import { MAX_ANNUAL_DAYS } from "@/lib/validation"
import { Help, Row, Section, type FieldsProps } from "./section"

const MONTHS = MONTH_NAMES.map((name, i) => ({ value: i + 1, label: name.toLowerCase() }))

export function YearFields({ draft, onChange, current, todayKey, title, help }: FieldsProps & { title: string; help?: string }) {
  const lowest = lowestAllowedAnnualDays(draft, current, todayKey)
  const days = Array.from({ length: daysInAnyYear(draft.accrualMonth) }, (_, i) => ({ value: i + 1, label: String(i + 1) }))
  return (
    <Section title={title} help={help}>
      <Row>
        <div>
          <p className="font-medium">Semesterdagar per år</p>
          {lowest > 0 && draft.annualDays <= lowest && <Help>Du har redan planerat {lowest} av dem.</Help>}
        </div>
        <NumberField
          label="Semesterdagar per år"
          value={draft.annualDays}
          min={Math.max(1, lowest)}
          max={MAX_ANNUAL_DAYS}
          onChange={(annualDays) => onChange({ ...draft, annualDays })}
        />
      </Row>
      <Row>
        <div>
          <p className="font-medium">Semesteråret börjar</p>
          <Help>Då får du nya dagar.</Help>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <Select label="Dag" value={draft.accrualDay} options={days} onChange={(day) => onChange(changeStart(draft, { day }))} />
          <Select label="Månad" value={draft.accrualMonth} options={MONTHS} onChange={(month) => onChange(changeStart(draft, { month }))} />
        </div>
      </Row>
    </Section>
  )
}
