"use client"

import { WEEKDAYS } from "@/lib/planner-constants"
import { cn } from "@/lib/utils"

const NAMES: Record<number, string> = { 1: "Måndag", 2: "Tisdag", 3: "Onsdag", 4: "Torsdag", 5: "Fredag", 6: "Lördag", 0: "Söndag" }

/** Seven round weekday toggles (M T O T F L S), Monday first. */
export function WeekdayChips({
  value,
  onToggle,
  ...aria
}: {
  value: number[]
  onToggle: (weekday: number) => void
  "aria-label"?: string
  "aria-labelledby"?: string
}) {
  return (
    <div role="group" className="grid max-w-[302px] grid-cols-7 gap-1.5" {...aria}>
      {WEEKDAYS.map(({ value: weekday, label }) => {
        const active = value.includes(weekday)
        return (
          <button
            key={weekday}
            type="button"
            aria-pressed={active}
            aria-label={NAMES[weekday]}
            title={NAMES[weekday]}
            onClick={() => onToggle(weekday)}
            className={cn(
              "flex aspect-square w-full cursor-pointer items-center justify-center rounded-full border text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent",
              active ? "border-ink bg-ink text-bg" : "border-hairline text-ink-mute hover:border-hairline-strong hover:text-ink",
            )}
          >
            {label.charAt(0)}
          </button>
        )
      })}
    </div>
  )
}
