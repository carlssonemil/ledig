"use client"

import { useCallback, useEffect, useState, type CSSProperties } from "react"
import { TriangleAlert } from "lucide-react"
import { useCopy } from "@/lib/copy/provider"
import { cn } from "@/lib/utils"

/** `leaving` is a message on its way out: still seen, but no longer in use. */
export type ToastMessage = { id: number; text: string; undo?: () => void; error?: boolean; leaving?: boolean }

const VISIBLE_MS = 6000

export function useToast() {
  const [message, setMessage] = useState<ToastMessage | null>(null)
  const show = useCallback((next: Omit<ToastMessage, "id" | "leaving">) => setMessage((m) => ({ ...next, id: (m?.id ?? 0) + 1 })), [])
  const hide = useCallback(() => setMessage((m) => m && { ...m, leaving: true }), [])
  /** Only takes away a message that has left, never one that came in its place. */
  const remove = useCallback(() => setMessage((m) => (m?.leaving ? null : m)), [])
  return { message, show, hide, remove }
}

type ToastProps = { onHide: () => void; onGone: () => void }

/** What just happened, with a way back. Stays while it's hovered or focused. */
export function Toast({ message, ...props }: ToastProps & { message: ToastMessage | null }) {
  // A new message is a new box: it comes in from the edge, and isn't held because the one before it was.
  const box = message && <ToastBox key={message.id} message={message} {...props} />

  // Both regions are always there: screen readers only announce changes in a region they already know.
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-6 z-30 flex justify-center">
      <div role="status">{!message?.error && box}</div>
      <div role="alert">{message?.error && box}</div>
    </div>
  )
}

function ToastBox({ message, onHide, onGone }: ToastProps & { message: ToastMessage }) {
  const copy = useCopy()
  const [held, setHeld] = useState(false)
  const { leaving } = message

  useEffect(() => {
    if (leaving || held) return
    const timer = setTimeout(onHide, VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [leaving, held, onHide])

  return (
    <div
      inert={leaving}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onAnimationEnd={() => leaving && onGone()}
      style={{ "--from-y": "14px" } as CSSProperties}
      className={cn(
        "flex items-center gap-4 rounded-[14px] px-[18px] py-[11px] text-[15px] font-medium shadow-pop",
        leaving ? "leave" : "enter pointer-events-auto",
        message.error ? "bg-error-fill text-on-error" : "bg-ink text-bg",
      )}
    >
      {message.error && <TriangleAlert aria-hidden className="size-[18px] shrink-0" />}
      <span>{message.text}</span>
      {message.undo && (
        <button type="button" onClick={message.undo} className="font-semibold underline underline-offset-[3px] focus-visible:outline-bg">
          {copy.toast.undo}
        </button>
      )}
    </div>
  )
}
