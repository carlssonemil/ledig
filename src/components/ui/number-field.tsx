import { useCopy } from "@/lib/copy/provider"
import { stepWhole } from "@/lib/whole-step"
import { Button } from "./button"

export function NumberField({ value, min, max, onChange, label }: {
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  label: string
}) {
  const copy = useCopy()
  const less = stepWhole(value, -1, min, max)
  const more = stepWhole(value, 1, min, max)
  return (
    <div role="group" aria-label={label} className="grid shrink-0 grid-cols-[40px_52px_40px] items-center">
      <Button variant="square" aria-label={copy.settings.fewer(label)} disabled={less === value} onClick={() => onChange(less)}>−</Button>
      <b aria-live="polite" className="text-center text-lg font-semibold tracking-[-0.02em]">{copy.number(value)}</b>
      <Button variant="square" aria-label={copy.settings.more(label)} disabled={more === value} onClick={() => onChange(more)}>+</Button>
    </div>
  )
}
