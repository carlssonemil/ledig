import type { Copy } from "@/lib/copy/sv"
import type { NextBreak } from "@/lib/planning-view"
import { inclusiveDayCount, type AccrualWindow, type Balance } from "@/lib/pool-rules"
import { nextSentence } from "@/lib/year-copy"

/** The last days of a vacation year, when days that are left are about to be lost: two months. */
const ENDING_DAYS = 61

export type YearPhase = "open" | "ending" | "past"

export function yearPhase(window: AccrualWindow, todayKey: string): YearPhase {
  if (window.end < todayKey) return "past"
  return window.start <= todayKey && inclusiveDayCount(todayKey, window.end) <= ENDING_DAYS ? "ending" : "open"
}

/** The sentences in the yellow banner. */
export function bannerText(copy: Copy, { balance, window, year, todayKey, next, used, expiring, saving, saved }: {
  balance: Balance
  /** The vacation year the balance is counted for, and its title: "2026" or "2026/27". */
  window: AccrualWindow
  year: string
  todayKey: string
  /** null when another year than the current one is shown. */
  next: NextBreak | null
  /** Vacation days planned in that vacation year, of any kind. */
  used: number
  /** Saved and extra days that expire before the vacation year ends. */
  expiring: number
  /** Normal days left that are saved automatically if they aren't used. */
  saving: number
  /** All days saved from the year, used or not. */
  saved: number
}): { title: string; detail: string | null; canSave: boolean } {
  const phase = yearPhase(window, todayKey)
  const unsaved = balance.normal - saving
  // Without any days it's rather a year before the user joined than one with everything left.
  if (phase === "past") {
    const name = copy.year.named(year)
    if (used === 0) return { title: copy.year.nothingUsed(name), detail: null, canSave: false }
    return { title: unsaved === 0 && saved > 0 ? copy.year.saved(saved, name) : copy.year.past(unsaved, name), detail: null, canSave: unsaved >= 1 }
  }

  const left = balance.normal + balance.stored + balance.extra
  const title = copy.year.daysLeft(left)
  const atRisk = Math.max(0, unsaved) + expiring
  if (phase === "ending" && left > 0 && atRisk > 0) return { title, detail: copy.year.ending(Math.min(atRisk, left), left, window.end), canSave: unsaved >= 1 }
  return { title, detail: next && nextSentence(copy, next), canSave: false }
}
