"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { fetchYearDataAction } from "@/actions/year-data"
import type { YearData } from "@/lib/year-data-loader"
import { buildMonths, buildMonthRangeLabel } from "@/lib/planning-utils"
import { defaultYear, parseView, parseYearParam, yearAfterViewSwitch } from "@/lib/year-window"
import type { Planner, YearWindow } from "./use-planner"

/** If the year slide never reports completion (hidden tab, reduced motion quirks) the data is shown anyway. */
const ANIMATION_FALLBACK_MS = 800
const MAX_FETCH_ATTEMPTS = 3

const LOAD_ERROR = "Kunde inte hämta det året. Försök igen."

type Pending = { seq: number; data: YearData; target: YearWindow; push: boolean }
type Fetched = { status: "ok"; data: YearData } | { status: "error" } | { status: "stale" }

function pushUrl({ year, view }: YearWindow) {
  const params = new URLSearchParams({ year: String(year), view })
  window.history.pushState(null, "", `${window.location.pathname}?${params.toString()}`)
}

interface Options {
  seed: YearWindow
  /** The window whose data is on screen. Written here, read by the planner for its balance requests. */
  windowRef: RefObject<YearWindow>
  accrualMonth: number
  accrualDay: number
  todayKey: string
  planner: Pick<Planner, "applyYearData" | "whenIdle" | "getVersion" | "notify" | "refreshBalance">
  /** Called whenever the viewed year / view changes, so the open day editor can close. */
  onFocusChange: () => void
}

/**
 * The viewed year + view (calendar / accrual) and the loading of other years.
 * The shown window changes at once; the data for it is committed (and the URL pushed) when it has arrived and the
 * slide animation has finished. A failed load puts the previous window back.
 */
export function useYearWindow({ seed, windowRef, accrualMonth, accrualDay, todayKey, planner, onFocusChange }: Options) {
  const { applyYearData, whenIdle, getVersion, notify, refreshBalance } = planner

  const [win, setWin] = useState<YearWindow>(seed)
  const [slideDir, setSlideDir] = useState<1 | -1>(1)
  const [loading, setLoading] = useState(false)
  const [navId, setNavId] = useState(0)

  const shown = useRef<YearWindow>(seed)
  const navSeq = useRef(0)
  const loadingRef = useRef(false)
  const pending = useRef<Pending | null>(null)
  const animDone = useRef(true)

  const months = useMemo(() => buildMonths(win.year, win.view, accrualMonth), [win, accrualMonth])
  const rangeLabel = buildMonthRangeLabel(win.view, accrualMonth, win.year)

  const show = useCallback((next: YearWindow) => {
    shown.current = next
    setWin(next)
  }, [])

  const setLoadingBoth = useCallback((value: boolean) => {
    loadingRef.current = value
    setLoading(value)
  }, [])

  const flush = useCallback(() => {
    const p = pending.current
    if (!p || p.seq !== navSeq.current) return
    pending.current = null
    applyYearData(p.data)
    windowRef.current = p.target
    if (p.push) pushUrl(p.target)
    setLoadingBoth(false)
  }, [applyYearData, windowRef, setLoadingBoth])

  const onSlideComplete = useCallback(() => {
    animDone.current = true
    flush()
  }, [flush])

  useEffect(() => {
    if (!loading) return
    const t = setTimeout(onSlideComplete, ANIMATION_FALLBACK_MS)
    return () => clearTimeout(t)
  }, [loading, navId, onSlideComplete])

  /** Fetches after queued changes have settled; repeats if a change started or finished during the fetch. */
  const fetchFresh = useCallback(
    async (target: YearWindow, seq: number): Promise<Fetched> => {
      for (let attempt = 0; attempt < MAX_FETCH_ATTEMPTS; attempt++) {
        await whenIdle()
        if (seq !== navSeq.current) return { status: "stale" }
        const before = getVersion()
        let data: Awaited<ReturnType<typeof fetchYearDataAction>>
        try {
          data = await fetchYearDataAction(target.year, target.view)
        } catch {
          data = { error: LOAD_ERROR }
        }
        if (seq !== navSeq.current) return { status: "stale" }
        if ("error" in data) return { status: "error" }
        if (getVersion() === before || attempt === MAX_FETCH_ATTEMPTS - 1) return { status: "ok", data }
      }
      return { status: "error" }
    },
    [whenIdle, getVersion],
  )

  const navigate = useCallback(
    async (target: YearWindow, opts: { push?: boolean; force?: boolean } = {}) => {
      if (loadingRef.current && !opts.force) return
      const seq = ++navSeq.current
      const previous = windowRef.current
      onFocusChange()
      setSlideDir(target.year >= shown.current.year ? 1 : -1)
      show(target)
      pending.current = null
      animDone.current = false
      setLoadingBoth(true)
      setNavId((n) => n + 1)

      const result = await fetchFresh(target, seq)
      if (result.status === "stale") return
      if (result.status === "error") {
        setSlideDir(previous.year >= target.year ? 1 : -1)
        show(previous)
        setLoadingBoth(false)
        notify(LOAD_ERROR)
        return
      }
      pending.current = { seq, data: result.data, target, push: opts.push ?? true }
      if (animDone.current) flush()
    },
    [windowRef, onFocusChange, show, setLoadingBoth, fetchFresh, notify, flush],
  )

  const changeView = useCallback(
    (next: YearWindow["view"]) => {
      if (loadingRef.current || next === shown.current.view) return
      const year = yearAfterViewSwitch(shown.current.year, shown.current.view, next, accrualMonth, accrualDay, todayKey)
      if (year !== shown.current.year) {
        void navigate({ year, view: next })
        return
      }
      // Same year: both views are already loaded, only the balance (which accrual year it counts) changes.
      const target = { year, view: next }
      onFocusChange()
      show(target)
      windowRef.current = target
      pushUrl(target)
      void refreshBalance(target)
    },
    [accrualMonth, accrualDay, todayKey, navigate, onFocusChange, show, windowRef, refreshBalance],
  )

  const goToYear = useCallback(
    (delta: -1 | 1) => void navigate({ year: shown.current.year + delta, view: shown.current.view }),
    [navigate],
  )

  // Browser Back / Forward: follow the URL.
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search)
      const view = parseView(params.get("view"), accrualMonth)
      const year = parseYearParam(params.get("year")) ?? defaultYear(view, accrualMonth, accrualDay, todayKey)
      const current = windowRef.current
      if (year === current.year && view === current.view) return
      void navigate({ year, view }, { push: false, force: true })
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [accrualMonth, accrualDay, todayKey, windowRef, navigate])

  return {
    year: win.year,
    view: win.view,
    months,
    rangeLabel,
    slideDir,
    loading,
    goToYear,
    changeView,
    onSlideComplete,
  }
}
