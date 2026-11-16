"use client"

import { useEffect, useEffectEvent } from "react"
import { monthStepFromKey } from "@/lib/keyboard"

/** ←/→ step the focused month (unless a field, dialog or the day editor owns the key); Escape closes the editor. */
export function useMonthKeys(onStep: (delta: -1 | 1) => void, onEscape: () => void) {
  const handle = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape") {
      if (!e.defaultPrevented) onEscape()
      return
    }
    const step = monthStepFromKey(e)
    if (step !== 0) onStep(step)
  })

  useEffect(() => {
    const listener = (e: KeyboardEvent) => handle(e)
    window.addEventListener("keydown", listener)
    return () => window.removeEventListener("keydown", listener)
  }, [])
}
