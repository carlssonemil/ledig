import { dayWord, formatDays } from "@/lib/planning-view"
import { cn } from "@/lib/utils"

export interface RangeResultProps {
  /** `empty`: no valid range yet. `outside`: the balance cannot be checked in the browser. `overdraw`: more days than the pools hold. */
  status: "empty" | "ok" | "outside" | "overdraw"
  /** Days the plan would newly charge. */
  newCost: number
  alreadyPlanned: number
  /** Days left in the selected pools after the plan; null when it cannot be known. */
  remainingAfter: number | null
  /** Shown instead of the second figure's caption when `status` is `outside`. */
  windowText?: string
}

/** The two figures under the date field: what the range charges and what is left afterwards. */
export function RangeResult({ status, newCost, alreadyPlanned, remainingAfter, windowText }: RangeResultProps) {
  const empty = status === "empty"
  const showAfter = (status === "ok" || status === "overdraw") && remainingAfter !== null
  return (
    <div
      aria-live="polite"
      className={cn("flex rounded-[14px] bg-bg-sunk px-4 py-3.5", status === "overdraw" && "ring-1 ring-warn/45")}
    >
      <div className="flex-1">
        <p className={cn("text-2xl leading-none font-semibold tracking-tight tabular-nums", empty ? "text-hairline-strong" : "text-ink")}>
          {empty ? "–" : formatDays(newCost)}
        </p>
        <p className="mt-1 text-xs text-ink-mute">
          {empty ? "Välj ett intervall" : `${dayWord(newCost)} dras`}
          {!empty && alreadyPlanned > 0 && <span className="block">({alreadyPlanned} redan planerade)</span>}
        </p>
      </div>
      <div className="ml-4 flex-1 border-l border-hairline-strong pl-4">
        <p
          className={cn(
            "text-2xl leading-none font-semibold tracking-tight tabular-nums",
            status === "overdraw" ? "text-warn" : showAfter ? "text-ink" : "text-hairline-strong",
          )}
        >
          {showAfter ? formatDays(remainingAfter) : "–"}
        </p>
        <p className="mt-1 text-xs text-ink-mute">
          {empty ? (
            "för att se vad det kostar"
          ) : status === "outside" ? (
            windowText
          ) : (
            <>
              kvar efter<span className="block">i valda pooler</span>
            </>
          )}
        </p>
      </div>
    </div>
  )
}
