"use client"

import { useEffect } from "react"
import { TriangleAlert, X } from "lucide-react"

const AUTO_DISMISS_MS = 7000

/** Small, non-blocking message at the bottom of the screen for failures that happen away from a form. */
export function PlannerNotice({ id, message, onDismiss }: { id: number; message: string; onDismiss: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, AUTO_DISMISS_MS)
    return () => clearTimeout(t)
  }, [id, onDismiss])

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex justify-center">
      <div
        role="alert"
        className="pointer-events-auto flex max-w-md items-start gap-2.5 rounded-md border border-hairline bg-surface px-3.5 py-3 text-[13px] leading-snug text-ink shadow-sh-pop"
      >
        <TriangleAlert aria-hidden className="mt-px size-4 shrink-0 text-warn" />
        <span className="flex-1">{message}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Stäng meddelande"
          className="-mr-1 cursor-pointer rounded-md p-0.5 text-ink-mute outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  )
}
