"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { fetchYearDataAction } from "@/actions/year-data"
import { isRedirecting } from "@/lib/redirecting"
import { MAX_YEAR, MIN_YEAR } from "@/lib/validation"
import type { YearData } from "@/lib/year-data-loader"
import { defaultYear, parseView, parseYearParam, yearAfterViewSwitch, type ViewMode } from "@/lib/year-window"
import type { Accrual } from "@/lib/pool-rules"

export type YearWindow = { year: number; view: ViewMode }
type Shown = YearWindow & { data: YearData }

const LOAD_ERROR = "Kunde inte hämta det året. Försök igen."
const STALE = "Sparat, men året kunde inte uppdateras. Ladda om sidan."
const CONNECTION = "Något gick fel. Kontrollera anslutningen och försök igen."

const accrualOf = (data: YearData): Accrual => ({ month: data.settings.accrualMonth, day: data.settings.accrualDay })

const urlOf = ({ year, view }: YearWindow) => `${window.location.pathname}?${new URLSearchParams({ year: String(year), view })}`

/**
 * The year on screen. Changes are saved one at a time and the year is read again after each, so nothing is ever
 * guessed in the browser. Every read has a number and only the newest one is shown.
 */
export function useYear({ initial, todayKey, onError, onNavigate }: {
  initial: Shown
  todayKey: string
  onError: (message: string) => void
  /** Called when the browser's Back or Forward changes the year. */
  onNavigate: () => void
}) {
  const [shown, setShown] = useState<Shown>(initial)
  /** The year being loaded because the user moved to it. */
  const [loading, setLoading] = useState<YearWindow | null>(null)

  const current = useRef<Shown>(initial)
  const target = useRef<YearWindow>({ year: initial.year, view: initial.view })
  const newest = useRef(0)
  const reading = useRef(false)
  const push = useRef(false)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  const show = useCallback((next: Shown) => {
    current.current = next
    target.current = { year: next.year, view: next.view }
    setShown(next)
    if (push.current) window.history.pushState(null, "", urlOf(next))
    push.current = false
  }, [])

  /** Reads a year and shows it, unless a newer read has started meanwhile. Resolves to false when it failed. */
  const load = useCallback(
    async (to: YearWindow): Promise<boolean> => {
      const read = ++newest.current
      reading.current = true
      target.current = to
      const data = await fetchYearDataAction(to.year).catch(() => ({ error: LOAD_ERROR }))
      if (read !== newest.current) return true
      reading.current = false
      setLoading(null)
      if ("error" in data) {
        target.current = { year: current.current.year, view: current.current.view }
        push.current = false
        return false
      }
      show({ ...to, data })
      return true
    },
    [show],
  )

  const go = useCallback(
    async (to: YearWindow, withUrl: boolean) => {
      if (to.year < MIN_YEAR || to.year > MAX_YEAR) return
      if (to.year === current.current.year) {
        // Both views of a year are loaded together, so nothing has to be read. A read that is already running may be
        // the one after a change: it's replaced by a new one, never just dropped.
        push.current = withUrl
        show({ ...current.current, view: to.view })
        setLoading(null)
        if (reading.current && !(await load(to))) onError(LOAD_ERROR)
        return
      }
      push.current = withUrl
      setLoading(to)
      if (!(await load(to))) onError(LOAD_ERROR)
    },
    [load, show, onError],
  )

  const stepYear = useCallback((by: 1 | -1) => void go({ ...target.current, year: target.current.year + by }, true), [go])

  const changeView = useCallback(
    (view: ViewMode) => {
      const from = target.current
      if (view === from.view) return
      void go({ year: yearAfterViewSwitch(from.year, from.view, view, accrualOf(current.current.data), todayKey), view }, true)
    },
    [go, todayKey],
  )

  /** Saves something, then reads the year again. `then` shows another year or view afterwards. */
  const run = useCallback(
    <R extends { ok: true } | { error: string }>(job: () => Promise<R>, then?: YearWindow): Promise<R | { error: string }> => {
      const result = queue.current.then(async () => {
        let saved: R
        try {
          saved = await job()
        } catch (e) {
          // Logged out meanwhile: the login page is on its way, so whatever is waiting just keeps waiting.
          if (isRedirecting(e)) return new Promise<never>(() => {})
          return { error: CONNECTION }
        }
        if ("error" in saved) return saved
        // After the caller has said that it's saved, so that this is the message that stays.
        if (!(await load(then ?? target.current))) setTimeout(() => onError(STALE))
        else if (then) window.history.replaceState(null, "", urlOf(then))
        return saved
      })
      queue.current = result
      return result
    },
    [load, onError],
  )

  const reload = useCallback(async () => {
    await load(target.current)
  }, [load])

  useEffect(() => {
    const onPopState = () => {
      const accrual = accrualOf(current.current.data)
      const params = new URLSearchParams(window.location.search)
      const view = parseView(params.get("view"), accrual)
      const year = parseYearParam(params.get("year")) ?? defaultYear(view, accrual, todayKey)
      onNavigate()
      void go({ year, view }, false)
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [go, onNavigate, todayKey])

  return { ...shown, loading, stepYear, changeView, run, reload }
}
