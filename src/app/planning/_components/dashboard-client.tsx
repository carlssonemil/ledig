"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Header } from "./header"
import { MonthFocus } from "./month-focus"
import { YearOverview } from "./year-overview"
import { SummaryPanel } from "./summary-panel"
import { UpcomingList } from "./upcoming-list"
import { DayEditor } from "./day-editor"
import { MobileMonthNav } from "./mobile-month-nav"
import { PlannerNotice } from "./planner-notice"
import { PlanVacationModal } from "./plan-vacation-modal"
import { weekdayCostFn } from "./plan-preview"
import { SettingsModal, type SettingsSnapshot } from "./settings-modal"
import { HeatmapContext, type HeatmapContextValue, type PoolBreakdown, type PoolType } from "./heatmap-context"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import type { PoolEntry } from "@/actions/settings"
import type { DayMap } from "@/lib/day-map"
import { classifierFromDayMap, plannedDatesOf } from "@/lib/planner-state"
import {
  balanceWindowLabel,
  derivePeriods,
  nextBreak,
  periodsInRange,
  plannedByMonth,
  plannedValue,
  windowBounds,
} from "@/lib/planning-view"
import { useIsMobile } from "@/lib/use-is-mobile"
import { useTodayKey } from "@/lib/use-today-key"
import type { AccrualWindow } from "@/lib/pool-balance"
import type { ViewMode } from "@/lib/year-window"
import { useLastDefined } from "../_hooks/use-last-defined"
import { useMonthKeys } from "../_hooks/use-month-keys"
import { usePlanner, type YearWindow } from "../_hooks/use-planner"
import { useYearWindow } from "../_hooks/use-year-window"

interface DashboardClientProps {
  userName: string
  userEmail: string
  initialDayMap: DayMap
  initialPoolBreakdown: PoolBreakdown
  initialYear: number
  initialView: ViewMode
  workingDays: number[]
  initialHolidayDates: string[]
  settingsSnapshot: SettingsSnapshot
  settingsPools: PoolEntry[]
  expiringWithin30Days: string | null
  poolTypesAvailable: PoolType[]
  /** Today (Stockholm) as the server saw it; the client keeps it current afterwards. */
  todayKey: string
  /** The accrual year `initialPoolBreakdown.normal` refers to. */
  balanceWindow: AccrualWindow
  holidayWarning?: string
}

export function DashboardClient({
  userName,
  userEmail,
  initialDayMap,
  initialPoolBreakdown,
  initialYear,
  initialView,
  workingDays,
  initialHolidayDates,
  settingsSnapshot,
  settingsPools,
  expiringWithin30Days,
  poolTypesAvailable,
  todayKey: serverToday,
  balanceWindow: initialBalanceWindow,
  holidayWarning: initialHolidayWarning,
}: DashboardClientProps) {
  const { accrualMonth, accrualDay } = settingsSnapshot
  const isCompact = useIsMobile(1024)
  const todayKey = useTodayKey(serverToday)

  const [planModalOpen, setPlanModalOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const closeEditor = useCallback(() => setSelectedDate(null), [])

  const windowRef = useRef<YearWindow>({ year: initialYear, view: initialView })
  const planner = usePlanner(
    {
      dayMap: initialDayMap,
      balance: initialPoolBreakdown,
      balanceWindow: initialBalanceWindow,
      holidayDates: initialHolidayDates,
      holidayWarning: initialHolidayWarning,
    },
    windowRef,
  )
  const win = useYearWindow({
    seed: { year: initialYear, view: initialView },
    windowRef,
    accrualMonth,
    accrualDay,
    todayKey,
    isCompact,
    planner,
    onFocusChange: closeEditor,
  })
  const { dayMap } = planner

  // Midnight passed (or the tab woke up on a new day): "today"-anchored balances change.
  const knownToday = useRef(todayKey)
  const { refreshBalance } = planner
  useEffect(() => {
    if (knownToday.current === todayKey) return
    knownToday.current = todayKey
    void refreshBalance()
  }, [todayKey, refreshBalance])

  const { startKey, endKey } = useMemo(() => windowBounds(win.months), [win.months])
  const periods = useMemo(() => derivePeriods(dayMap), [dayMap])
  const windowPeriods = useMemo(() => periodsInRange(periods, startKey, endKey), [periods, startKey, endKey])
  const monthTotals = useMemo(() => plannedByMonth(dayMap), [dayMap])
  const plannedNow = useMemo(() => plannedValue(dayMap, startKey, endKey), [dayMap, startKey, endKey])
  const isCurrentWindow = todayKey >= startKey && todayKey <= endKey
  const next = isCurrentWindow ? nextBreak(periods, todayKey) : null

  const manualHalfDays = settingsSnapshot.halfDaysEnabled && settingsSnapshot.halfDayRule === "manual"
  const { savePlanned, removePlanned, notify, balance, balanceWindow } = planner
  const heatmapContextValue = useMemo<HeatmapContextValue>(
    () => ({
      poolTypesAvailable,
      remaining: balance,
      balanceWindow,
      manualHalfDays,
      onSave: savePlanned,
      onRemove: removePlanned,
      onNotice: notify,
    }),
    [poolTypesAvailable, balance, balanceWindow, manualHalfDays, savePlanned, removePlanned, notify],
  )

  useMonthKeys(win.stepMonth, closeEditor)

  // Inputs of the plan-range preview: it charges days exactly like the server by reading the classified day map.
  const classify = useMemo(
    () => classifierFromDayMap(dayMap, weekdayCostFn(workingDays, planner.holidayDates)),
    [dayMap, workingDays, planner.holidayDates],
  )
  const plannedDates = useMemo(() => plannedDatesOf(dayMap), [dayMap])

  const focused = win.months[win.focusIndex]
  // The editor keeps its date while the popover / drawer animates out.
  const editorDate = useLastDefined(selectedDate)
  const editor = editorDate ? <DayEditor key={editorDate} date={editorDate} info={dayMap[editorDate]} onClose={closeEditor} /> : null

  return (
    <HeatmapContext.Provider value={heatmapContextValue}>
      <Header
        name={userName}
        email={userEmail}
        onSettingsClick={() => setSettingsOpen(true)}
        onPlanClick={() => setPlanModalOpen(true)}
      />

      <div className="flex flex-col gap-8">
        {/* Top band (desktop): summary + upcoming/day editor. `contents` on small screens so children can be ordered. */}
        <div className="contents lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start lg:gap-14 lg:border-b lg:border-hairline lg:pb-8">
          <div className="order-1 lg:order-none">
            <SummaryPanel
              remaining={planner.available}
              planned={plannedNow}
              poolBreakdown={balance}
              next={next}
              expiringWithin30Days={expiringWithin30Days}
              balanceLabel={balanceWindowLabel(balanceWindow)}
              holidayWarning={planner.holidayWarning}
            />
          </div>
          <div className="order-4 lg:order-none">
            <UpcomingList
              periods={isCurrentWindow ? periods : windowPeriods}
              todayKey={todayKey}
              mode={isCurrentWindow ? "upcoming" : "all"}
            />
          </div>
        </div>

        <div className="contents lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-10">
          {/* Left: whole year as mini-months (desktop). Not mounted on small screens, where it is hidden anyway. */}
          <div className="hidden lg:block lg:border-r lg:border-hairline lg:py-1 lg:pr-8">
            {!isCompact && (
              <YearOverview
                months={win.months}
                dayMap={dayMap}
                plannedByMonth={monthTotals}
                todayKey={todayKey}
                focusIndex={win.focusIndex}
                onFocus={win.focusMonth}
                rangeLabel={win.rangeLabel}
                onPrevYear={() => win.goToYear(-1)}
                onNextYear={() => win.goToYear(1)}
                view={win.view}
                showViewToggle={accrualMonth !== 1}
                onViewChange={win.changeView}
                loading={win.loading}
                year={win.year}
                slideDir={win.slideDir}
                onSlideComplete={win.onSlideComplete}
              />
            )}
          </div>

          {/* Small screens: year navigation, view switch, month pills and the "Hela året" sheet instead of the left pane */}
          <MobileMonthNav
            months={win.months}
            dayMap={dayMap}
            plannedByMonth={monthTotals}
            todayKey={todayKey}
            focusIndex={win.focusIndex}
            onFocus={win.focusMonth}
            loading={win.loading}
            rangeLabel={win.rangeLabel}
            onPrevYear={() => win.goToYear(-1)}
            onNextYear={() => win.goToYear(1)}
            view={win.view}
            showViewToggle={accrualMonth !== 1}
            onViewChange={win.changeView}
          />

          {/* Focused month */}
          <div className="order-3 lg:order-none">
            <MonthFocus
              year={focused.year}
              month={focused.month}
              dayMap={dayMap}
              todayKey={todayKey}
              selectedDate={selectedDate}
              loading={win.loading}
              onSelectDate={setSelectedDate}
              onClose={closeEditor}
              editor={isCompact ? undefined : editor}
              onPrev={() => win.stepMonth(-1)}
              onNext={() => win.stepMonth(1)}
              dir={win.monthDir}
              instant={win.loading}
            />
          </div>
        </div>
      </div>

      {isCompact && (
        <Drawer open={selectedDate !== null} onOpenChange={(open) => !open && closeEditor()}>
          <DrawerContent className="px-4 pt-2 pb-6">
            <DrawerTitle className="sr-only">Planera dag</DrawerTitle>
            {editor}
          </DrawerContent>
        </Drawer>
      )}

      <PlanVacationModal
        open={planModalOpen}
        onOpenChange={setPlanModalOpen}
        poolTypesAvailable={poolTypesAvailable}
        poolBreakdown={balance}
        workingDays={workingDays}
        holidayDates={planner.holidayDates}
        onSaved={planner.applyRangeSaved}
        classify={classify}
        plannedDates={plannedDates}
        balanceWindow={balanceWindow}
      />

      <SettingsModal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        snapshot={settingsSnapshot}
        pools={settingsPools}
      />

      {planner.notice && (
        <PlannerNotice id={planner.notice.id} message={planner.notice.text} onDismiss={planner.dismissNotice} />
      )}
    </HeatmapContext.Provider>
  )
}
