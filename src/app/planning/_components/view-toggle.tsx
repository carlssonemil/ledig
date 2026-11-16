"use client"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { ViewMode } from "@/lib/year-window"

const VIEW_OPTIONS = [
  { value: "accrual", label: "Semesterår" },
  { value: "calendar", label: "Kalenderår" },
] as const

interface ViewToggleProps {
  view: ViewMode
  onViewChange: (view: ViewMode) => void
  disabled?: boolean
}

/**
 * Semesterår / Kalenderår segmented control. The two segments are equally wide, so the sliding indicator is
 * plain CSS (no measuring): it is right on the server, on first paint and while the control is hidden.
 */
export function ViewToggle({ view, onViewChange, disabled }: ViewToggleProps) {
  return (
    <div role="group" aria-label="Visa" className="relative grid w-fit grid-cols-2 items-center rounded-pill bg-hairline p-0.5">
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-pill bg-surface shadow-sh-1 transition-transform duration-200 ease-out",
          view === "calendar" && "translate-x-full",
        )}
      />
      {VIEW_OPTIONS.map((o) => (
        <Button
          key={o.value}
          variant="segment"
          rounded="pill"
          aria-pressed={view === o.value}
          disabled={disabled}
          onClick={() => onViewChange(o.value)}
          className="relative z-10 h-auto px-3.5 py-1.5 text-xs aria-pressed:bg-transparent aria-pressed:shadow-none"
        >
          {o.label}
        </Button>
      ))}
    </div>
  )
}
