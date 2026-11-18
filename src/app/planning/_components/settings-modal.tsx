"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { saveSettingsAction, type PoolEntry } from "@/actions/settings"
import type { BlockedPool } from "@/lib/blocked-pools"
import { formatDateList } from "@/lib/blocked-pools"
import type { HalfDayRule } from "@/lib/holidays"
import { accrualToIso, isoToAccrual } from "@/lib/planner-constants"
import { AllocationSection } from "./settings/allocation-section"
import { PoolsSection } from "./settings/pools-section"
import { RulesSection } from "./settings/rules-section"
import { SettingsNav } from "./settings/settings-nav"
import { SettingsPanel, SettingsPanels } from "./settings/settings-panel"
import { isDirty, validateSettingsDraft, type SettingsProblem, type SettingsTab } from "./settings/settings-state"
import type { SettingsSnapshot } from "./settings/settings-types"
import { buildPoolUpdates, initialPoolsDraft, restoreBlockedPools, type PoolsDraft } from "./settings/pool-draft"

export type { SettingsSnapshot } from "./settings/settings-types"

interface SettingsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  snapshot: SettingsSnapshot
  pools: PoolEntry[]
}

const SAVE_FAILED = "Det gick inte att spara inställningarna. Försök igen."

/** The form body only exists while the dialog is open, so every opening starts from the props (and on the first tab). */
export function SettingsModal({ open, onOpenChange, snapshot, pools }: SettingsModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        bare
        title="Inställningar"
        className="flex max-h-[calc(100dvh-2rem)] w-[760px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden"
      >
        <SettingsForm snapshot={snapshot} pools={pools} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function SettingsForm({ snapshot, pools, onClose }: { snapshot: SettingsSnapshot; pools: PoolEntry[]; onClose: () => void }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [tab, setTab] = useState<SettingsTab>("year")
  const [annualDays, setAnnualDays] = useState(snapshot.annualDays)
  const [accrualDate, setAccrualDate] = useState<string | null>(() => accrualToIso(snapshot.accrualDay, snapshot.accrualMonth))
  const [workingDays, setWorkingDays] = useState<number[]>(snapshot.workingDays)
  const [halfDaysEnabled, setHalfDaysEnabled] = useState(snapshot.halfDaysEnabled)
  const [halfDayRule, setHalfDayRule] = useState<HalfDayRule>(snapshot.halfDayRule)
  const [evesAreFullDaysOff, setEvesAreFullDaysOff] = useState(snapshot.evesAreFullDaysOff)
  const [draft, setDraft] = useState<PoolsDraft>(() => initialPoolsDraft(pools))
  /** A problem the form found itself: it knows which tab owns it. */
  const [problem, setProblem] = useState<SettingsProblem | null>(null)
  /** Anything else (the server names no field): shown in the footer only. */
  const [footerError, setFooterError] = useState<string | null>(null)
  const [blocked, setBlocked] = useState<BlockedPool[]>([])

  const errorTabs = new Set<SettingsTab>(problem ? [problem.tab] : blocked.length > 0 ? ["pools"] : [])
  const dirty = isDirty({ annualDays, accrualDate, workingDays, halfDaysEnabled, halfDayRule, evesAreFullDaysOff, draft }, snapshot, pools)
  const poolCount = draft.pools.length + draft.newBatches.length

  function toggleWorkingDay(value: number) {
    setWorkingDays((prev) => (prev.includes(value) ? prev.filter((d) => d !== value) : [...prev, value]))
  }

  function handleSave() {
    setBlocked([])
    setProblem(null)
    setFooterError(null)
    const found = validateSettingsDraft({ accrualDate, workingDays, draft })
    if (found) {
      setProblem(found)
      setTab(found.tab)
      return
    }

    const { day, month } = isoToAccrual(accrualDate!)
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
            setTab("pools")
          } else {
            setFooterError(result.error)
          }
          return
        }
        router.refresh()
        onClose()
      } catch {
        setFooterError(SAVE_FAILED)
      }
    })
  }

  const footerNote = footerError ?? (blocked.length > 0 ? "Ingenting sparades" : dirty ? "Du har osparade ändringar" : "")

  return (
    <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
      <div className="shrink-0 bg-bg-sunk px-5 pt-6 pb-3 sm:w-[220px] sm:pt-8 sm:pr-3.5 sm:pb-5">
        <DialogTitle className="text-[26px] sm:px-3 sm:text-2xl">Inställningar</DialogTitle>
        <DialogDescription className="sr-only">
          Ändra hur många semesterdagar du har, dina regler och sparade eller extra dagar.
        </DialogDescription>
        <div className="mt-3.5 sm:mt-5">
          <SettingsNav tab={tab} onTabChange={setTab} errorTabs={errorTabs} poolCount={poolCount} />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col px-5 pt-5 pb-5 sm:px-8 sm:pt-8 sm:pb-7">
        <SettingsPanels>
          {/* All panels stay mounted (only the active one is shown) so a half-filled form survives a tab switch. */}
          <SettingsPanel id="year" active={tab} problem={problem}>
            <AllocationSection
              annualDays={annualDays}
              onAnnualDaysChange={setAnnualDays}
              savedAnnualDays={snapshot.annualDays}
              accrualDate={accrualDate}
              onAccrualDateChange={setAccrualDate}
            />
          </SettingsPanel>
          <SettingsPanel id="rules" active={tab} problem={problem}>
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
          </SettingsPanel>
          <SettingsPanel id="pools" active={tab} problem={problem}>
            {blocked.length > 0 && <BlockedPoolsNotice blocked={blocked} />}
            <PoolsSection original={pools} draft={draft} onDraftChange={setDraft} />
          </SettingsPanel>
        </SettingsPanels>

        <div className="mt-4 flex flex-col gap-3 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p role={footerError ? "alert" : undefined} className={footerError ? "min-w-0 text-xs font-semibold text-warn" : "min-w-0 text-xs text-ink-mute"}>
            {footerNote}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="ghost" size="lg" onClick={onClose}>
              Avbryt
            </Button>
            <Button size="lg" rounded="pill" onClick={handleSave} disabled={isPending} className="flex-1 px-5 sm:flex-none">
              {isPending ? "Sparar…" : "Spara ändringar"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function BlockedPoolsNotice({ blocked }: { blocked: BlockedPool[] }) {
  return (
    <div role="alert" className="mb-5 rounded-md border border-warn/40 bg-bg-sunk p-3 text-sm text-warn">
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
