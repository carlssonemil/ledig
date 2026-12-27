import { useState } from "react"
import { useCopy } from "@/lib/copy/provider"
import type { PoolType } from "@/lib/day-map"
import { cn } from "@/lib/utils"
import { KINDS } from "@/lib/year-copy"

const MOST_TILES = 60

/** One square per vacation day, in the colour of its kind. The heading above says the same in words. */
export function DayTiles({ counts }: { counts: Record<PoolType, number> }) {
  const { setup } = useCopy()
  // The tiles that are there from the start don't grow, only the ones added later.
  const key = KINDS.map((k) => counts[k]).join()
  const [start] = useState(key)
  const [live, setLive] = useState(false)
  if (!live && key !== start) setLive(true)

  const tiles = KINDS.flatMap((kind) => Array.from({ length: counts[kind] }, (_, i) => ({ kind, id: `${kind}-${i}` })))
  const more = tiles.length - MOST_TILES
  return (
    <div aria-hidden className="mt-5">
      <div className={cn("grid grid-cols-10 gap-[5px] sm:grid-cols-15 sm:gap-1.5", live && "tiles--live")}>
        {tiles.slice(0, MOST_TILES).map(({ kind, id }) => (
          <i key={id} className={`tile kind-${kind}`} />
        ))}
      </div>
      {more > 0 && <p className="mt-2 text-sm text-ink-mute">{setup.more(more)}</p>}
    </div>
  )
}
