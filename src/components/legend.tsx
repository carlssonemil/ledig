import type { ReactNode } from "react"
import { Swatch } from "@/components/ui/swatch"
import type { PoolType } from "@/lib/day-map"
import type { Balance } from "@/lib/pool-rules"
import { KINDS, KIND_WORDS, legendParts } from "@/lib/year-copy"

const Item = ({ children }: { children: ReactNode }) => <li className="flex items-center gap-2">{children}</li>

/**
 * What the colours mean, with days left per kind. Saved and extra days with none left are only named when the year
 * has such days (`used`), and otherwise left out. A year that is over has no days left to count (`counts`).
 */
export function Legend({ balance, used, counts = true, eves, halfDays }: { balance: Balance; used: readonly PoolType[]; counts?: boolean; eves: boolean; halfDays: boolean }) {
  const has = (k: PoolType) => k === "normal" || balance[k] !== 0
  return (
    <ul aria-label="Färgerna i kalendern" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] text-ink-mute sm:gap-x-[18px]">
      {KINDS.filter((k) => (counts ? has(k) : k === "normal") || used.includes(k)).map((k) => {
        const left = counts && has(k) ? legendParts(k, balance[k]) : null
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
