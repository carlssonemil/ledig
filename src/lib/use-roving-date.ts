"use client"

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react"
import { initialTabStop, nextGridDate, type ArrowKey } from "@/lib/year-grid"

const ARROWS: readonly string[] = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]

/** True for the keys that move focus. Used on key up, so focus that comes back from a closed dialog doesn't count. */
export const movedByKey = (key: string) => key === "Tab" || ARROWS.includes(key)

/**
 * Keyboard use of a calendar: the whole calendar is one tab stop and the arrow keys move between days.
 * Day buttons need `data-date`, `tabIndex` from `tabStop` and `ref` from `register`.
 * `onLeave` gets a date that isn't on screen, so that the caller can show it; focus follows when it appears.
 */
export function useRovingDate({ visible, all = visible, start, onLeave }: {
  visible: string[]
  all?: string[]
  start: string
  onLeave?: (date: string) => void
}) {
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const waiting = useRef<string | null>(null)
  const [stop, setStop] = useState<string | null>(null)
  const tabStop = stop && visible.includes(stop) ? stop : initialTabStop(visible, start)

  const register = useCallback((date: string, el: HTMLButtonElement | null) => {
    if (el) buttons.current.set(date, el)
    else buttons.current.delete(date)
  }, [])

  useEffect(() => {
    const button = waiting.current && buttons.current.get(waiting.current)
    if (!button) return
    waiting.current = null
    button.focus()
  })

  const onKeyDown = (e: KeyboardEvent) => {
    if (!ARROWS.includes(e.key) || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
    const from = e.target instanceof HTMLElement ? e.target.dataset.date : undefined
    if (!from) return
    e.preventDefault()
    const next = nextGridDate(all, from, e.key as ArrowKey)
    setStop(next)
    const button = buttons.current.get(next)
    button?.focus()
    // Not drawn, or hidden: a hidden button can't take focus.
    if (!button || document.activeElement !== button) {
      waiting.current = next
      onLeave?.(next)
    }
  }

  return { tabStop, register, onKeyDown, onFocusDate: setStop }
}
