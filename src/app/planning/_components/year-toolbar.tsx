"use client"

import type { ViewMode } from "@/lib/year-window"
import { ViewToggle } from "./view-toggle"
import { YearNav } from "./year-nav"

export interface YearToolbarProps {
  rangeLabel: string
  onPrevYear: () => void
  onNextYear: () => void
  view: ViewMode
  /** Only when the accrual year does not start on 1 January. */
  showViewToggle: boolean
  onViewChange: (view: ViewMode) => void
  loading?: boolean
}

/** "Hela året" label, the Semesterår / Kalenderår switch and the year arrows above the grid. */
export function YearToolbar({ rangeLabel, onPrevYear, onNextYear, view, showViewToggle, onViewChange, loading }: YearToolbarProps) {
  return (
    <div className="mb-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 className="text-[11.5px] font-medium tracking-[0.07em] text-ink-mute uppercase">Hela året</h2>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {showViewToggle && <ViewToggle view={view} onViewChange={onViewChange} disabled={loading} />}
        <YearNav rangeLabel={rangeLabel} onPrev={onPrevYear} onNext={onNextYear} disabled={loading} />
      </div>
    </div>
  )
}
