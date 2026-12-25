"use client"

import { useCallback, useEffect, useState } from "react"
import { TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"

export type ToastMessage = { id: number; text: string; undo?: () => void; error?: boolean }

const VISIBLE_MS = 6000

export function useToast() {
  const [message, setMessage] = useState<ToastMessage | null>(null)
  const show = useCallback((next: Omit<ToastMessage, "id">) => setMessage((m) => ({ ...next, id: (m?.id ?? 0) + 1 })), [])
  const hide = useCallback(() => setMessage(null), [])
  return { message, show, hide }
}

/** What just happened, with a way back. Stays while it's hovered or focused. */
export function Toast({ message, onHide }: { message: ToastMessage | null; onHide: () => void }) {
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (!message || held) return
    const timer = setTimeout(onHide, VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [message, held, onHide])

  const box = message && (
    <div
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={cn(
        "pointer-events-auto flex items-center gap-4 rounded-[14px] px-[18px] py-[11px] text-[15px] font-medium shadow-pop",
        message.error ? "bg-error-fill text-on-error" : "bg-ink text-bg",
      )}
    >
      {message.error && <TriangleAlert aria-hidden className="size-[18px] shrink-0" />}
      <span>{message.text}</span>
      {message.undo && (
        <button
          type="button"
          onClick={() => {
            setHeld(false)
            message.undo?.()
          }}
          className="font-semibold underline underline-offset-[3px] focus-visible:outline-bg"
        >
          Ångra
        </button>
      )}
    </div>
  )

  // Both regions are always there: screen readers only announce changes in a region they already know.
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-6 z-30 flex justify-center">
      <div role="status">{!message?.error && box}</div>
      <div role="alert">{message?.error && box}</div>
    </div>
  )
}
