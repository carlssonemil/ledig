"use client"

import { useSyncExternalStore } from "react"
import { todayStockholm } from "@/lib/stockholm"

const MIN_DELAY = 1000
const MAX_DELAY = 60 * 60 * 1000

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Stockholm",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
})

/** Milliseconds until the next Europe/Stockholm midnight (within a second; DST days are re-checked when the timer fires). */
export function msUntilStockholmMidnight(now: Date = new Date()): number {
  const [h, m, s] = timeFormatter.format(now).split(":").map(Number)
  return 86_400_000 - ((h * 60 + m) * 60 + s) * 1000 - now.getMilliseconds()
}

function subscribe(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout>
  const arm = () => {
    // Re-arm at least hourly so a sleeping laptop or a DST shift cannot leave the timer far off.
    const delay = Math.min(MAX_DELAY, Math.max(MIN_DELAY, msUntilStockholmMidnight() + 50))
    timer = setTimeout(() => {
      onChange()
      arm()
    }, delay)
  }
  arm()
  document.addEventListener("visibilitychange", onChange)
  window.addEventListener("focus", onChange)
  return () => {
    clearTimeout(timer)
    document.removeEventListener("visibilitychange", onChange)
    window.removeEventListener("focus", onChange)
  }
}

/** Today's Stockholm date key. Starts as the server's value and follows midnight / tab visibility afterwards. */
export function useTodayKey(serverToday: string): string {
  return useSyncExternalStore(subscribe, () => todayStockholm(), () => serverToday)
}
