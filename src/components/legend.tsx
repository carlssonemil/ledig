import type { ReactNode } from "react"
import { Swatch } from "@/components/ui/swatch"
import type { Balance } from "@/lib/pool-rules"
import { KINDS, KIND_WORDS, legendParts } from "@/lib/year-copy"

const Item = ({ children }: { children: ReactNode }) => <li className="flex items-center gap-2">{children}</li>

/** What the colours mean, with days left per kind when there is a balance. */
export function Legend({ balance, eves, halfDays }: { balance?: Balance; eves: boolean; halfDays: boolean }) {
  return (
    <ul aria-label="Färgerna i kalendern" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] text-ink-mute sm:gap-x-[18px]">
      {KINDS.map((k) => {
        const left = balance && legendParts(k, balance[k])
        return (
          <Item key={k}>
            <Swatch kind={k} />
            {left ? <span><b className="font-semibold text-ink">{left.count}</b> {left.words}</span> : capitalize(KIND_WORDS[k].one)}
          </Item>
        )
      })}
      <Item><Swatch kind="off" />{eves ? "Röd dag eller afton" : "Röd dag"}</Item>
      {halfDays && <Item><Swatch kind="half" />Halvdag</Item>}
    </ul>
  )
}

const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1)
