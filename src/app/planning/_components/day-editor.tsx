"use client"

import { useEffect, useRef, useState } from "react"
import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { DOW_FULL, monthNameLower } from "@/lib/calendar-names"
import type { DayInfo } from "@/lib/day-map"
import { PoolPicker } from "./pool-picker"
import { useHeatmap, type PoolBreakdown, type PoolType } from "./heatmap-context"
import { InlineError } from "@/components/ui/inline-error"

const POOL_TYPES: PoolType[] = ["normal", "stored", "extra"]

export interface DayEditorProps {
  date: string // "YYYY-MM-DD"
  info: DayInfo | undefined
  onClose: () => void
}

/**
 * Plan / edit / remove a single day. The parent owns the container (popover or drawer)
 * and must render this with key={date} so the form state resets per day.
 * An edited label is saved when the field loses focus and, for every other way out (Escape, outside click,
 * X, switching day), when the editor goes away.
 */
export function DayEditor({ date, info, onClose }: DayEditorProps) {
  const { remaining, poolTypesAvailable, manualHalfDays, balanceWindow, onSave, onRemove, onNotice } = useHeatmap()

  const isPlanned = !!info?.plannedId
  const isNationalHalfDay = !!info?.halfDayHolidayName
  const isHoliday = !!info?.holidayName && !isNationalHalfDay
  // The server only stores half days on half-day eves (or with the manual rule); an existing one can always be unmarked.
  const canMarkHalfDay = isNationalHalfDay || manualHalfDays || !!info?.plannedIsHalfDay
  const notPlannable = !isPlanned && (info?.state === "holiday" || info?.state === "weekend")

  const [label, setLabel] = useState(info?.plannedLabel ?? "")
  const [poolType, setPoolType] = useState<PoolType>(() => {
    if (info?.plannedPoolType) return info.plannedPoolType
    return poolTypesAvailable.find((t) => remaining[t] > 0) ?? poolTypesAvailable[0] ?? "normal"
  })
  const [isHalfDay, setIsHalfDay] = useState(info?.plannedIsHalfDay ?? false)
  const [busy, setBusy] = useState<"saving" | "removing" | null>(null)
  const [error, setError] = useState<string | null>(null)

  const d = new Date(date + "T00:00:00")
  const dowLabel = DOW_FULL[d.getDay()].toUpperCase()
  const dateLabel = `${d.getDate()} ${monthNameLower(d.getMonth())}`

  // Days the date's pool can still give. The normal pool is counted per accrual year: for a date outside the
  // year the figures belong to, the browser cannot tell and leaves the decision to the server.
  const currentCost = info?.plannedIsHalfDay ? 0.5 : 1
  const inBalanceWindow = date >= balanceWindow.start && date <= balanceWindow.end
  const capacityOf = (type: PoolType): number | null => {
    if (!poolTypesAvailable.includes(type)) return 0
    if (type === "normal" && !inBalanceWindow) return null
    return remaining[type] + (isPlanned && info?.plannedPoolType === type ? currentCost : 0)
  }
  const pickerRemaining = Object.fromEntries(POOL_TYPES.map((t) => [t, capacityOf(t) ?? remaining[t]])) as PoolBreakdown
  const isOverdrawn = (type: PoolType, half: boolean) => {
    const left = capacityOf(type)
    return left !== null && left < (half ? 0.5 : 1)
  }
  const overdrawn = isOverdrawn(poolType, isHalfDay)

  async function save({
    close = false,
    pool = poolType,
    text = label,
    half = isHalfDay,
  }: { close?: boolean; pool?: PoolType; text?: string; half?: boolean } = {}) {
    // What the editor showed before this change, for putting the form back if the save fails.
    const before = { poolType: info?.plannedPoolType ?? poolType, label: info?.plannedLabel ?? "", isHalfDay: info?.plannedIsHalfDay ?? false }
    if (!poolTypesAvailable.includes(pool)) {
      setError("Ingen pool tillgänglig")
      return
    }
    if (isOverdrawn(pool, half)) {
      setError("Inte tillräckligt med dagar i den här poolen")
      return
    }
    setBusy("saving")
    setError(null)
    try {
      const result = await onSave(date, { poolType: pool, label: text.trim() || null, isHalfDay: half })
      if (result.error) {
        setError(result.error)
        if (isPlanned) {
          setPoolType(before.poolType)
          setLabel(before.label)
          setIsHalfDay(before.isHalfDay)
        }
      } else if (close) onClose()
    } finally {
      setBusy(null)
    }
  }

  async function handleRemove() {
    if (!isPlanned) return
    setBusy("removing")
    setError(null)
    try {
      const result = await onRemove(date)
      if (result.error) setError(result.error)
      else onClose()
    } finally {
      setBusy(null)
    }
  }

  const labelChanged = label.trim() !== (info?.plannedLabel ?? "").trim()

  // Leaving the editor with an unsaved label (Escape, outside click, X, another day) must not lose it.
  const latest = useRef({ date, label, labelChanged, isPlanned, busy: busy !== null, poolType, isHalfDay })
  useEffect(() => {
    latest.current = { date, label, labelChanged, isPlanned, busy: busy !== null, poolType, isHalfDay }
  })
  useEffect(
    () => () => {
      const s = latest.current
      if (!s.isPlanned || s.busy || !s.labelChanged) return
      void onSave(s.date, { poolType: s.poolType, label: s.label.trim() || null, isHalfDay: s.isHalfDay }).then((r) => {
        if (r.error) onNotice(r.error)
      })
    },
    [onSave, onNotice],
  )

  const chipTone = isHoliday ? "bg-[var(--cell-holiday-soft)] text-[var(--cell-holiday-ink)]" : "bg-accent-soft text-accent-ink"
  const chipDot = isHoliday ? "bg-[var(--cell-holiday-border)]" : "bg-accent"

  return (
    <div data-day-editor>
      <div className="mb-[18px]">
        <p className="text-[length:var(--text-micro)] font-semibold tracking-widest text-ink-mute">{dowLabel}</p>
        <p className="font-serif text-[28px] leading-tight font-normal tracking-[-0.025em] text-ink">{dateLabel}</p>
        {(isHoliday || isNationalHalfDay) && (
          <span className={`mt-2 inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-semibold ${chipTone}`}>
            <span className={`size-1.5 shrink-0 rounded-full ${chipDot}`} />
            {isNationalHalfDay ? `Halvdag · ${info!.halfDayHolidayName}` : info!.holidayName}
          </span>
        )}
      </div>

      {notPlannable ? (
        <p className="text-sm leading-snug text-ink-mute" role="alert">
          Det går inte att planera semester på en ledig dag.
        </p>
      ) : (
        // A fieldset disables every control inside it while a change is being saved.
        <fieldset disabled={busy !== null} className="m-0 min-w-0 border-0 p-0">
          <Input
            aria-label="Etikett"
            className="mb-3.5 h-[38px] px-3 text-sm"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={() => {
              if (isPlanned && labelChanged) void save()
            }}
            placeholder="Anteckning (valfritt)"
          />

          <p className="mb-1.5 text-xs font-medium text-ink-mute">Dra från</p>
          <div className="mb-3.5">
            <PoolPicker
              value={poolType}
              remaining={pickerRemaining}
              onChange={(newType) => {
                setPoolType(newType)
                setError(null)
                if (isPlanned) void save({ pool: newType })
              }}
            />
          </div>

          {canMarkHalfDay && (
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p id="half-day-label" className="text-sm text-ink">Halvdag</p>
                <p className="text-xs text-ink-mute">Räknas som 0,5 dag</p>
              </div>
              <Switch
                aria-labelledby="half-day-label"
                checked={isHalfDay}
                onCheckedChange={(checked) => {
                  setIsHalfDay(checked)
                  setError(null)
                  if (isPlanned) void save({ half: checked })
                }}
              />
            </div>
          )}

          {(error || (overdrawn && !isPlanned)) && (
            <InlineError className="mb-3 text-xs">
              {error ?? "Inte tillräckligt med dagar i den här poolen"}
            </InlineError>
          )}

          {isPlanned ? (
            <Button variant="outline" size="lg" rounded="pill" className="w-full" onClick={handleRemove}>
              <Trash2 className="size-3.5" />
              {busy === "removing" ? "Tar bort…" : "Ta bort"}
            </Button>
          ) : (
            <Button size="lg" rounded="pill" className="w-full" onClick={() => save({ close: true })} disabled={overdrawn}>
              {busy === "saving" ? "Lägger till…" : "Lägg till"}
            </Button>
          )}
        </fieldset>
      )}
    </div>
  )
}
