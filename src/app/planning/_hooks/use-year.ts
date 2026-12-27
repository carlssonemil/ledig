"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { fetchYearDataAction } from "@/actions/year-data"
import { useCopy } from "@/lib/copy/provider"
import { isRedirecting } from "@/lib/redirecting"
import { MAX_YEAR, MIN_YEAR } from "@/lib/validation"
import type { YearData } from "@/lib/year-data-loader"
import { defaultYear, parseView, parseYearParam, yearAfterViewSwitch, type ViewMode } from "@/lib/year-window"
import type { Accrual } from "@/lib/pool-rules"

export type YearWindow = { year: number; view: ViewMode }
type Shown = YearWindow & { data: YearData }

const accrualOf = (data: YearData): Accrual => ({ month: data.settings.accrualMonth, day: data.settings.accrualDay })

const urlOf = ({ year, view }: YearWindow) => `${window.location.pathname}?${new URLSearchParams({ year: String(year), view })}`

function windowFromUrl(accrual: Accrual, todayKey: string): YearWindow {
  const params = new URLSearchParams(window.location.search)
  const view = parseView(params.get("view"), accrual)
  return { year: parseYearParam(params.get("year")) ?? defaultYear(view, accrual, todayKey), view }
}

/**
 * What was last shown for the data a page came with. When someone leaves and comes back with Back or Forward, Next.js
 * shows the page with the same data as the first time, without the changes made since.
 */
const lastShown = new WeakMap<YearData, Shown>()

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
  const { errors } = useCopy()
  const pageData = useRef(initial.data)
  /** Set when the page has been shown before, see `lastShown`. */
  const [returned] = useState(() => lastShown.get(initial.data))
  const [shown, setShown] = useState<Shown>(returned ?? initial)
  /** The year being loaded because the user moved to it. */
  const [loading, setLoading] = useState<YearWindow | null>(null)

  const current = useRef<Shown>(shown)
  const target = useRef<YearWindow>({ year: shown.year, view: shown.view })
  const newest = useRef(0)
  /** A read is running or needed, so what's shown may be old. */
  const reading = useRef(returned !== undefined)
  const push = useRef(false)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  const show = useCallback(
    (next: Shown) => {
      current.current = next
      target.current = { year: next.year, view: next.view }
      lastShown.set(pageData.current, next)
      setShown(next)
      if (push.current) window.history.pushState(null, "", urlOf(next))
      push.current = false
    },
    [],
  )

  /** Reads a year and shows it, unless a newer read has started meanwhile. Resolves to false when it failed. */
  const load = useCallback(
    async (to: YearWindow): Promise<boolean> => {
      const read = ++newest.current
      reading.current = true
      target.current = to
      const data = await fetchYearDataAction(to.year).catch(() => ({ error: "" }))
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
        if (reading.current && !(await load(to))) onError(errors.loadYear)
        return
      }
      push.current = withUrl
      setLoading(to)
      if (!(await load(to))) onError(errors.loadYear)
    },
    [load, show, onError, errors],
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
          return { error: errors.connection }
        }
        if ("error" in saved) return saved
        // After the caller has said that it's saved, so that this is the message that stays.
        if (!(await load(then ?? target.current))) setTimeout(() => onError(errors.stale))
        else if (then) window.history.replaceState(null, "", urlOf(then))
        return saved
      })
      queue.current = result
      return result
    },
    [load, onError, errors],
  )

  const reload = useCallback(async () => {
    await load(target.current)
  }, [load])

  // Back on a page that was left: the address says which year, and the server how it looks now.
  const arrived = useRef(false)
  useEffect(() => {
    if (arrived.current) return
    arrived.current = true
    if (returned) void go(windowFromUrl(accrualOf(returned.data), todayKey), false)
  }, [go, returned, todayKey])

  // Another language sends the page again with new data. What's on screen stays, and is what Back should show.
  useEffect(() => {
    pageData.current = initial.data
    lastShown.set(initial.data, current.current)
  }, [initial.data])

  useEffect(() => {
    const onPopState = () => {
      onNavigate()
      void go(windowFromUrl(accrualOf(current.current.data), todayKey), false)
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [go, onNavigate, todayKey])

  return { ...shown, loading, stepYear, changeView, run, reload }
}
