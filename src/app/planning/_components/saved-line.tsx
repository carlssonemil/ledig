import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Swatch } from "@/components/ui/swatch"
import { useCopy } from "@/lib/copy/provider"
import type { SavedLine as Line } from "@/lib/saved-days"

/** What happens with leftover days, with a way to change it. Or a question, when they may have been added already. */
export function SavedLine({ line, title, onChange, onAnswer }: {
  line: Line
  title: (year: number) => string
  onChange: () => void
  /** The number of days to save: only those already planned when the rest is there already. */
  onAnswer: (days: number) => Promise<void>
}) {
  const say = useCopy().year
  const [pending, setPending] = useState<"yes" | "no" | null>(null)
  const from = title(line.year)
  const answer = async (which: "yes" | "no") => {
    if (line.kind !== "ask") return
    setPending(which)
    await onAnswer(which === "yes" ? line.planned : line.days)
    setPending(null)
  }

  return (
    <li className="flex items-baseline gap-2.5">
      <Swatch kind="stored" className="size-[11px] rounded-[3px]" />
      {line.kind === "ask" ? (
        <div role="group" aria-label={say.savedQuestion(from)} className="grid gap-2.5 pb-1">
          <p className="text-ink">{say.savedQuestion(from)}</p>
          <div className="flex gap-1.5">
            <Button variant="soft" className="px-4" pending={pending === "yes"} disabled={pending !== null} onClick={() => void answer("yes")}>{say.yes}</Button>
            <Button variant="soft" className="px-4" pending={pending === "no"} disabled={pending !== null} onClick={() => void answer("no")}>{say.noSave(line.days)}</Button>
          </div>
        </div>
      ) : (
        <p>
          {line.kind === "to-next" ? say.saving(line.days, from, title(line.year + 1)) : say.saved(line.days, from)}{" "}
          <button type="button" aria-label={say.changeSaved(from)} className="text-ink underline underline-offset-3" onClick={onChange}>{say.change}</button>
        </p>
      )}
    </li>
  )
}
