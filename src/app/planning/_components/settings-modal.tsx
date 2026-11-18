"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { saveSettingsAction, type PoolEntry } from "@/actions/settings"
import type { BlockedPool } from "@/lib/blocked-pools"
import { formatDateList } from "@/lib/blocked-pools"
import type { HalfDayRule } from "@/lib/holidays"
import { accrualToIso, isoToAccrual } from "@/lib/planner-constants"
import { AllocationSection } from "./settings/allocation-section"
import { PoolsSection } from "./settings/pools-section"
import { RulesSection } from "./settings/rules-section"
import {
  buildPoolUpdates,
  initialPoolsDraft,
  restoreBlockedPools,
  validatePoolsDraft,
  type PoolsDraft,
} from "./settings/pool-draft"

export interface SettingsSnapshot {
  annualDays: number
  accrualDay: number
  accrualMonth: number
  workingDays: number[]
  halfDaysEnabled: boolean
  halfDayRule: HalfDayRule
  evesAreFullDaysOff: boolean
}

interface SettingsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  snapshot: SettingsSnapshot
  pools: PoolEntry[]
}

const SAVE_FAILED = "Det gick inte att spara inställningarna. Försök igen."

/** The form body only exists while the dialog is open, so every opening starts from the props. */
export function SettingsModal({ open, onOpenChange, snapshot, pools }: SettingsModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Din semesterprofil"
        subtitle="Inställningar"
        description="Ändra hur många semesterdagar du har, dina regler och sparade eller extra dagar."
        className="max-h-[88vh] w-[630px] overflow-y-auto"
      >
        <SettingsForm snapshot={snapshot} pools={pools} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function SettingsForm({ snapshot, pools, onClose }: { snapshot: SettingsSnapshot; pools: PoolEntry[]; onClose: () => void }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [annualDays, setAnnualDays] = useState(snapshot.annualDays)
  const [accrualDate, setAccrualDate] = useState<string | null>(() => accrualToIso(snapshot.accrualDay, snapshot.accrualMonth))
  const [workingDays, setWorkingDays] = useState<number[]>(snapshot.workingDays)
  const [halfDaysEnabled, setHalfDaysEnabled] = useState(snapshot.halfDaysEnabled)
  const [halfDayRule, setHalfDayRule] = useState<HalfDayRule>(snapshot.halfDayRule)
  const [evesAreFullDaysOff, setEvesAreFullDaysOff] = useState(snapshot.evesAreFullDaysOff)
  const [draft, setDraft] = useState<PoolsDraft>(() => initialPoolsDraft(pools))
  const [error, setError] = useState<string | null>(null)
  const [blocked, setBlocked] = useState<BlockedPool[]>([])

  function toggleWorkingDay(value: number) {
    setWorkingDays((prev) => (prev.includes(value) ? prev.filter((d) => d !== value) : [...prev, value]))
  }

  function handleSave() {
    setBlocked([])
    if (!accrualDate) return setError("Välj ett startdatum för semesteråret.")
    if (workingDays.length === 0) return setError("Välj minst en arbetsdag.")
    const poolProblem = validatePoolsDraft(draft)
    if (poolProblem) return setError(poolProblem)
    setError(null)

    const { day, month } = isoToAccrual(accrualDate)
    startTransition(async () => {
      try {
        const result = await saveSettingsAction({
          annualDays,
          accrualDay: day,
          accrualMonth: month,
          workingDays,
          halfDaysEnabled,
          halfDayRule,
          evesAreFullDaysOff,
          poolsToDelete: draft.deletedIds,
          newExtraBatches: draft.newBatches.map((b) => ({ ...b, label: b.label.trim() })),
          poolUpdates: buildPoolUpdates(draft),
        })
        if (result?.error) {
          if (result.blockedPools?.length) {
            setBlocked(result.blockedPools)
            setDraft((d) => restoreBlockedPools(d, pools, result.blockedPools ?? []))
            setError(null)
          } else {
            setError(result.error)
          }
          return
        }
        router.refresh()
        onClose()
      } catch {
        setError(SAVE_FAILED)
      }
    })
  }

  return (
    <>
      <div className="space-y-5">
        <AllocationSection
          annualDays={annualDays}
          onAnnualDaysChange={setAnnualDays}
          savedAnnualDays={snapshot.annualDays}
          accrualDate={accrualDate}
          onAccrualDateChange={setAccrualDate}
        />
        <div className="border-t border-hairline" />
        <RulesSection
          halfDaysEnabled={halfDaysEnabled}
          onHalfDaysEnabledChange={setHalfDaysEnabled}
          halfDayRule={halfDayRule}
          onHalfDayRuleChange={setHalfDayRule}
          evesAreFullDaysOff={evesAreFullDaysOff}
          onEvesAreFullDaysOffChange={setEvesAreFullDaysOff}
          workingDays={workingDays}
          onToggleWorkingDay={toggleWorkingDay}
        />
        <div className="border-t border-hairline" />
        <PoolsSection original={pools} draft={draft} onDraftChange={setDraft} />

        {blocked.length > 0 && <BlockedPoolsNotice blocked={blocked} />}
        {error && (
          <p role="alert" className="text-sm text-warn">
            {error}
          </p>
        )}
      </div>

      <div className="mt-6 flex items-center justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          Avbryt
        </Button>
        <Button rounded="pill" onClick={handleSave} disabled={isPending} className="shadow-sh-1">
          {isPending ? "Sparar…" : "Spara ändringar"}
        </Button>
      </div>
    </>
  )
}

function BlockedPoolsNotice({ blocked }: { blocked: BlockedPool[] }) {
  return (
    <div role="alert" className="rounded-lg border border-warn/40 bg-bg-sunk p-3 text-sm text-warn">
      <p className="font-medium">
        {blocked.length === 1 ? "Poolen" : "Poolerna"} kan inte tas bort eftersom {blocked.length === 1 ? "den" : "de"} har
        planerade dagar. Ingenting har sparats.
      </p>
      <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-ink">
        {blocked.map((b) => (
          <li key={b.poolId}>
            <span className="font-medium">{b.label}</span>: {formatDateList(b.dates)}
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-ink-mute">
        Ta bort eller flytta de planerade dagarna först. Poolerna har lagts tillbaka i listan.
      </p>
    </div>
  )
}
