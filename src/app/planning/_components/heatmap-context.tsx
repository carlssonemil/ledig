"use client"

import { createContext, useContext } from "react"

import type { PoolType } from "@/lib/day-map"
import type { AccrualWindow } from "@/lib/pool-balance"
import type { SaveDayData } from "../_hooks/use-planner"
export type { PoolType, SaveDayData }
export type PoolBreakdown = Record<PoolType, number>

export interface HeatmapContextValue {
  /** Pool types the user can plan from right now (the server picks the concrete pool). */
  poolTypesAvailable: PoolType[]
  /** Days left per pool type for `balanceWindow`. */
  remaining: PoolBreakdown
  /** The accrual year the normal-pool figure in `remaining` counts. */
  balanceWindow: AccrualWindow
  /** Half-days enabled with the manual rule: any workday may be marked half by hand. */
  manualHalfDays: boolean
  onSave: (date: string, data: SaveDayData) => Promise<{ error?: string }>
  onRemove: (date: string) => Promise<{ error?: string }>
  /** Shows a message outside the editor (for changes that finish after it has closed). */
  onNotice: (message: string) => void
}

export const HeatmapContext = createContext<HeatmapContextValue | null>(null)

export function useHeatmap() {
  const ctx = useContext(HeatmapContext)
  if (!ctx) throw new Error("useHeatmap must be used within DashboardClient")
  return ctx
}
