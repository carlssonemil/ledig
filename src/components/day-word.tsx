import { arrivalStyle } from "@/components/months"
import { pad2 } from "@/lib/date-key"
import { dayClassName } from "@/lib/day-labels"
import { staggered } from "@/lib/stagger"
import { cn } from "@/lib/utils"

/** Seven rows high. "#" is a planned day. */
const LETTERS = {
  "4": ["#  #", "#  #", "#  #", "####", "   #", "   #", "   #"],
  "0": ["####", "#  #", "#  #", "#  #", "#  #", "#  #", "####"],
  O: [" ## ", "#  #", "#  #", "#  #", "#  #", "#  #", " ## "],
  J: ["  ##", "   #", "   #", "   #", "   #", "#  #", " ## "],
  H: ["#  #", "#  #", "#  #", "####", "#  #", "#  #", "#  #"],
  "!": ["#", "#", "#", "#", "#", " ", "#"],
}
const WORDS = { "404": ["4", "0", "4"], "OJ!": ["O", "J", "!"], "OH!": ["O", "H", "!"] } as const
export type Word = keyof typeof WORDS

const ROWS = [0, 1, 2, 3, 4, 5, 6]
const NOT_SPECIAL = { today: false, past: false }

/** A word written with planned days, which arrive from left to right. Only a picture: the page has to say it in text too. */
export function DayWord({ word }: { word: Word }) {
  const rows = ROWS.map((r) => ` ${WORDS[word].map((letter) => LETTERS[letter][r]).join(" ")} `)
  const columns = rows[0].length
  const cells = rows.flatMap((row, r) => [...row].map((mark, c) => ({ key: `${pad2(c)}-${r}`, planned: mark === "#" })))
  const arriving = staggered(cells.filter((c) => c.planned).map((c) => c.key), { start: 120 })

  return (
    <div
      aria-hidden
      className="months--first grid w-full gap-[3px] sm:gap-1"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, maxWidth: columns * 46 }}
    >
      {cells.map(({ key, planned }, i) => (
        <span key={key} className={cn(dayClassName(planned ? "normal" : "work", NOT_SPECIAL), planned && "day--new")} style={arrivalStyle(arriving, key)}>
          {(i % 31) + 1}
        </span>
      ))}
    </div>
  )
}
