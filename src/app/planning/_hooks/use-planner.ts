"use client"

import { useCallback, useReducer, useRef, useState, type RefObject } from "react"
import { planDayAction, removePlannedDayAction } from "@/actions/planned-days"
import { fetchBalanceAction } from "@/actions/year-data"
import type { YearData } from "@/lib/year-data-loader"
import type { DayMap, PoolType } from "@/lib/day-map"
import {
  availableOf,
  initialPlannerState,
  optimisticToken,
  plannerReducer,
  type Balance,
} from "@/lib/planner-state"
import type { AccrualWindow } from "@/lib/pool-balance"
import type { PoolExpiry } from "@/lib/pool-expiry"
import type { ViewMode } from "@/lib/year-window"

export type YearWindow = { year: number; view: ViewMode }

export interface PlannerSeed {
  dayMap: DayMap
  balance: Balance
  balanceWindow: AccrualWindow
  expiries: PoolExpiry[]
  holidayDates: string[]
  holidayWarning?: string
}

export interface SaveDayData {
  poolType: PoolType
  label: string | null
  isHalfDay: boolean
}

/** Entry of a saved range as the server returns it; only date and poolId are guaranteed by the modal's prop type. */
export type SavedRangeEntry = { date: string; poolId: string } & Partial<{ id: string; poolType: PoolType; isHalfDay: boolean }>

const NETWORK_ERROR = "Något gick fel. Kontrollera anslutningen och försök igen."

type Meta = Pick<PlannerSeed, "balanceWindow" | "expiries" | "holidayDates" | "holidayWarning"> & { balance: Balance }
const metaOf = (s: PlannerSeed): Meta => ({
  balance: s.balance,
  balanceWindow: s.balanceWindow,
  expiries: s.expiries,
  holidayDates: s.holidayDates,
  holidayWarning: s.holidayWarning,
})

/**
 * Day map + balance of the viewed window. Changes are optimistic per date and rolled back per date;
 * balances are never computed here, they are re-read from the server once the queued changes have settled.
 */
export function usePlanner(seed: PlannerSeed, windowRef: RefObject<YearWindow>) {
  const [state, dispatch] = useReducer(plannerReducer, seed.dayMap, initialPlannerState)
  const [meta, setMeta] = useState<Meta>(() => metaOf(seed))
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null)

  // The server re-seeded the page (e.g. after saving settings): start over from its data.
  const [seenDayMap, setSeenDayMap] = useState(seed.dayMap)
  if (seenDayMap !== seed.dayMap) {
    setSeenDayMap(seed.dayMap)
    dispatch({ type: "reset", dayMap: seed.dayMap })
    setMeta(metaOf(seed))
  }

  const noticeId = useRef(0)
  const notify = useCallback((text: string) => setNotice({ id: ++noticeId.current, text }), [])
  const dismissNotice = useCallback(() => setNotice(null), [])

  /* Balance: one request token (seq) per read; a response only counts if it is still the newest and the
     viewed (year, view) is still the one it was asked for. */
  const balanceSeq = useRef(0)
  const refreshBalance = useCallback(
    async (target?: YearWindow) => {
      const asked = target ?? windowRef.current
      const seq = ++balanceSeq.current
      let result: Awaited<ReturnType<typeof fetchBalanceAction>>
      try {
        result = await fetchBalanceAction(asked.year, asked.view)
      } catch {
        result = { error: NETWORK_ERROR }
      }
      const now = windowRef.current
      if (seq !== balanceSeq.current || now.year !== asked.year || now.view !== asked.view) return
      if ("error" in result) {
        notify("Kunde inte uppdatera antalet dagar kvar. Siffrorna kan vara inaktuella.")
        return
      }
      setMeta((m) => ({ ...m, balance: result.poolBreakdown, balanceWindow: result.balanceWindow, expiries: result.expiries }))
    },
    [windowRef, notify],
  )

  /* Mutations run one at a time, in order. `version` changes whenever one starts or finishes, so a year fetch
     that overlapped a change can tell that its snapshot may be stale. */
  const chain = useRef<Promise<unknown>>(Promise.resolve())
  const inflight = useRef(0)
  const version = useRef(0)
  const tokens = useRef(0)
  const [busyCount, setBusyCount] = useState(0)

  const enqueue = useCallback(
    <T,>(job: () => Promise<T>): Promise<T> => {
      inflight.current++
      version.current++
      setBusyCount(inflight.current)
      const run = chain.current.then(job)
      const settle = () => {
        inflight.current--
        version.current++
        setBusyCount(inflight.current)
        if (inflight.current === 0) void refreshBalance()
      }
      chain.current = run.then(settle, settle)
      return run
    },
    [refreshBalance],
  )

  const savePlanned = useCallback(
    (date: string, data: SaveDayData): Promise<{ error?: string }> =>
      enqueue(async () => {
        const token = optimisticToken(++tokens.current)
        dispatch({ type: "optimistic-save", date, token, patch: { ...data } })
        let result: Awaited<ReturnType<typeof planDayAction>>
        try {
          result = await planDayAction({ date, poolType: data.poolType, label: data.label, isHalfDay: data.isHalfDay })
        } catch {
          result = { error: NETWORK_ERROR }
        }
        if ("error" in result) {
          dispatch({ type: "failed", token })
          return { error: result.error }
        }
        const saved = result.planned.find((p) => p.date === date) ?? result.planned[0]
        dispatch({
          type: "saved",
          date,
          token,
          entry: { id: saved.id, poolId: saved.poolId, poolType: saved.poolType, isHalfDay: saved.isHalfDay, label: data.label },
        })
        return {}
      }),
    [enqueue],
  )

  const removePlanned = useCallback(
    (date: string): Promise<{ error?: string }> =>
      enqueue(async () => {
        const token = optimisticToken(++tokens.current)
        dispatch({ type: "optimistic-remove", date, token })
        let result: Awaited<ReturnType<typeof removePlannedDayAction>>
        try {
          result = await removePlannedDayAction(date)
        } catch {
          result = { error: NETWORK_ERROR }
        }
        if ("error" in result) {
          dispatch({ type: "failed", token })
          return { error: result.error }
        }
        dispatch({ type: "removed", token })
        return {}
      }),
    [enqueue],
  )

  /** A range was stored by the server (plan modal): show it and read the balance again. */
  const applyRangeSaved = useCallback(
    (saved: ReadonlyArray<SavedRangeEntry>, label: string | null) => {
      version.current++
      const entries = saved.flatMap((e) =>
        e.id && e.poolType ? [{ id: e.id, date: e.date, poolId: e.poolId, poolType: e.poolType, isHalfDay: !!e.isHalfDay, label }] : [],
      )
      dispatch({ type: "merge", entries, label })
      void refreshBalance()
    },
    [refreshBalance],
  )

  /** Replaces the whole window with freshly loaded data (its balance is the newest one). */
  const applyYearData = useCallback((data: YearData) => {
    balanceSeq.current++
    dispatch({ type: "reset", dayMap: data.dayMap })
    setMeta({
      balance: data.balance.poolBreakdown,
      balanceWindow: data.balanceWindow,
      expiries: data.balance.expiries,
      holidayDates: data.holidayDates,
      holidayWarning: data.holidayWarning,
    })
  }, [])

  const whenIdle = useCallback(() => chain.current.then(() => undefined), [])
  const getVersion = useCallback(() => version.current, [])

  return {
    dayMap: state.dayMap,
    balance: meta.balance,
    available: availableOf(meta.balance),
    balanceWindow: meta.balanceWindow,
    expiries: meta.expiries,
    holidayDates: meta.holidayDates,
    holidayWarning: meta.holidayWarning,
    busy: busyCount > 0,
    notice,
    notify,
    dismissNotice,
    savePlanned,
    removePlanned,
    applyRangeSaved,
    applyYearData,
    refreshBalance,
    whenIdle,
    getVersion,
  }
}

export type Planner = ReturnType<typeof usePlanner>
