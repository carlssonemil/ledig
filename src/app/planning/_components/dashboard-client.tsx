"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { setDayMarkAction } from "@/actions/day-marks"
import { planRangeAction, saveVacationAction } from "@/actions/planned-days"
import { saveLeftoverAction } from "@/actions/saved-days"
import { saveSettingsAction } from "@/actions/settings"
import { Swatch } from "@/components/ui/swatch"
import type { Arriving } from "@/components/months"
import { VacationList } from "@/components/vacation-list"
import { YearGrid } from "@/components/year-grid"
import { eachDay } from "@/lib/date-key"
import { lingering } from "@/lib/lingering"
import { buildMonths } from "@/lib/planning-utils"
import { derivePeriods, nextBreak, periodsInRange, windowBounds, type Period } from "@/lib/planning-view"
import { balanceFor, createLedger, upcomingExpiries } from "@/lib/pool-rules"
import { savedLines, yearBatch, type Leftover } from "@/lib/saved-days"
import { staggered } from "@/lib/stagger"
import { useTodayKey } from "@/lib/use-today-key"
import { bannerText } from "@/lib/year-end"
import { partsOf } from "@/lib/vacation-edit"
import { expiryLine, savedSentence, savingSentence, splitToast, yearTitle } from "@/lib/year-copy"
import type { YearData } from "@/lib/year-data-loader"
import { balanceWindowFor, defaultYear, expiryHorizon, hasOwnVacationYear, loadedMonths, windowContains, type ViewMode } from "@/lib/year-window"
import { useYear } from "../_hooks/use-year"
import { AccountMenu } from "./account-menu"
import { CalendarBar } from "./calendar-bar"
import { EditDialog } from "./edit-dialog"
import { InlineError } from "@/components/ui/inline-error"
import { PlanDialog } from "./plan-dialog"
import { SaveDialog } from "./save-dialog"
import { SavedLine } from "./saved-line"
import { SettingsDialog } from "./settings-dialog"
import { Toast, useToast } from "./toast"
import { YearBanner } from "./year-banner"

type DialogRequest = { kind: "plan"; date: string | null } | { kind: "edit"; period: Period } | { kind: "settings" } | { kind: "save"; year: number; from: "banner" | "list" }
type OpenDialog = DialogRequest & { id: number; open: boolean }

/** How long a vacation stays highlighted after the pointer has left it. */
const LINGER_MS = 250
/** Planned days wait until the dialog in front of them has almost faded out, or until the text of a new page is there. */
const ARRIVE_AFTER_MS = 120
/** By then the last of them is in place. */
const ARRIVED_MS = 1000

const accrualOf = (s: Pick<YearData["settings"], "accrualMonth" | "accrualDay">) => ({ month: s.accrualMonth, day: s.accrualDay })

export interface DashboardProps {
  name: string
  email: string
  todayKey: string
  year: number
  view: ViewMode
  data: YearData
}

export function DashboardClient({ name, email, todayKey: serverToday, ...initial }: DashboardProps) {
  const todayKey = useTodayKey(serverToday)
  const toast = useToast()
  const { show: showToast, hide: hideToast } = toast
  const onError = useCallback((text: string) => showToast({ text, error: true }), [showToast])

  // The dialog keeps its content while it fades out; every opening gets a new id and starts afresh.
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const closeDialog = useCallback(() => setDialog((d) => d && { ...d, open: false }), [])

  const { year, view, data, loading, stepYear, changeView, run, reload } = useYear({ initial, todayKey, onError, onNavigate: closeDialog })
  const { settings, dayMap, pools, planned, holidayWarning } = data
  const accrual = accrualOf(settings)

  const months = useMemo(
    () => buildMonths(year, view, { month: settings.accrualMonth, day: settings.accrualDay }),
    [year, view, settings.accrualMonth, settings.accrualDay],
  )
  const { startKey, endKey } = windowBounds(months)
  const periods = useMemo(() => derivePeriods(dayMap), [dayMap])
  const periodOn = useMemo(() => new Map(periods.flatMap((p) => p.dates.map((d) => [d, p]))), [periods])
  const listed = periodsInRange(periods, startKey, endKey)
  const upcoming = upcomingExpiries(pools, planned, todayKey, accrual)
  const expiries = upcoming.filter((e) => e.date >= startKey && e.date <= expiryHorizon(endKey))
  const usedKinds = useMemo(
    () => Object.entries(dayMap).flatMap(([date, d]) => (d.plannedPoolType && date >= startKey && date <= endKey ? [d.plannedPoolType] : [])),
    [dayMap, startKey, endKey],
  )
  const halfDays = useMemo(
    () => Object.entries(dayMap).some(([date, d]) => d.baseState === "half" && date >= startKey && date <= endKey),
    [dayMap, startKey, endKey],
  )

  const balanceWindow = balanceWindowFor(view, year, accrual, todayKey)
  const balance = balanceFor(pools, planned, balanceWindow, todayKey, accrual)
  // What is counted: the vacation year, whichever view is on
  const countedYear = Number(balanceWindow.start.slice(0, 4))
  const titleOf = (y: number) => yearTitle(y, "accrual", accrual)
  const savedBatch = pools.find((p) => p.savedFrom === countedYear)
  const saves = savedLines(countedYear, { pools, planned, settings, todayKey })
  const showsToday = windowContains(year, view, accrual, todayKey)
  const { canSave, ...banner } = bannerText({
    balance,
    window: balanceWindow,
    year: titleOf(countedYear),
    todayKey,
    next: showsToday ? nextBreak(periods, todayKey, planned) : null,
    used: planned.filter((p) => p.date >= balanceWindow.start && p.date <= balanceWindow.end).length,
    expiring: upcoming.reduce((sum, e) => (e.date <= balanceWindow.end ? sum + e.left : sum), 0),
    saving: savedBatch?.followsYear ? createLedger(pools, planned, accrual).left(savedBatch, balanceWindow.start) : 0,
    saved: savedBatch?.total ?? 0,
  })

  const [pointed, setPointed] = useState<Period | null>(null)
  const [pointer] = useState(() => lingering(setPointed, LINGER_MS))
  // The weekends inside a vacation belong to it here, so crossing one doesn't let go of it.
  const spanOn = useMemo(() => new Map(periods.flatMap((p) => eachDay(p.start, p.end).map((d) => [d, p]))), [periods])
  const highlight = dialog?.open ? (dialog.kind === "edit" ? dialog.period.dates : null) : (pointed?.dates ?? null)
  const pointDate = useCallback((date: string | null) => pointer.set(date ? (spanOn.get(date) ?? null) : null), [pointer, spanOn])

  // Planned days arrive with the page (`entrance`), and later when they have just been planned.
  // Forgotten once they are in place, so that they don't appear again when the year is left and shown again.
  const [entrance] = useState<Arriving>(() =>
    staggered(Object.keys(dayMap).filter((d) => dayMap[d].plannedPoolType && d >= startKey && d <= endKey), { start: ARRIVE_AFTER_MS }),
  )
  const [arriving, setArriving] = useState<Arriving | null>(entrance)
  useEffect(() => {
    if (!arriving) return
    const timer = setTimeout(() => setArriving(null), ARRIVED_MS)
    return () => clearTimeout(timer)
  }, [arriving])

  // Focus goes back to what opened the dialog, or to a button that is always there when that is gone.
  const planButton = useRef<HTMLButtonElement>(null)
  const accountButton = useRef<HTMLButtonElement>(null)
  const opener = useRef<Element | null>(null)

  // Focus follows, so that Tab goes on from the list.
  const listHeading = useRef<HTMLHeadingElement>(null)
  const goToList = () => {
    listHeading.current?.focus({ preventScroll: true })
    listHeading.current?.scrollIntoView()
  }

  const openDialog = useCallback(
    (next: DialogRequest) => {
      opener.current = next.kind === "settings" ? accountButton.current : document.activeElement
      hideToast()
      pointer.clear()
      setDialog((d) => ({ ...next, id: (d?.id ?? 0) + 1, open: true }))
    },
    [hideToast, pointer],
  )
  const finalFocus = useCallback(() => {
    const el = opener.current
    return el instanceof HTMLElement && el.isConnected && el !== document.body ? el : (planButton.current ?? true)
  }, [])

  const onPickDate = useCallback(
    (date: string) => {
      const period = periodOn.get(date)
      openDialog(period ? { kind: "edit", period } : { kind: "plan", date })
    },
    [periodOn, openDialog],
  )

  /** Undoing is a change of its own. When it isn't possible, the year is read again to show how things are. */
  const undo = (job: () => Promise<{ ok: true } | { error: string }>) => async () => {
    hideToast()
    const result = await run(job)
    if (!("error" in result)) return showToast({ text: "Ändringen är ångrad." })
    onError(result.error)
    await reload()
  }

  /** Decides how many days to save from a year. Resolves to an error text, or null. */
  const saveLeftover = async (from: number, to: Leftover): Promise<string | null> => {
    const result = await run(() => saveLeftoverAction({ year: from, to }))
    if ("error" in result) return result.error
    const ended = yearBatch(from, accrual).accrualDate <= todayKey
    showToast({
      text: ended && to.days > 0 ? savedSentence(to.days, titleOf(from)) : savingSentence(to.days, titleOf(from), titleOf(from + 1)),
      undo: undo(() => saveLeftoverAction({ year: from, to: result.previous })),
    })
    return null
  }

  const dialogProps = dialog && { open: dialog.open, data, todayKey, onClose: closeDialog }

  return (
    <div className="mx-auto max-w-[1440px]">
      <YearBanner
        {...banner}
        planRef={planButton}
        onPlan={() => openDialog({ kind: "plan", date: null })}
        onSave={canSave ? () => openDialog({ kind: "save", year: countedYear, from: "banner" }) : undefined}
        account={<AccountMenu name={name} email={email} buttonRef={accountButton} onSettings={() => openDialog({ kind: "settings" })} />}
      />

      <main className="grid items-start gap-9 px-5 pt-6 pb-20 sm:px-9 sm:pt-[30px] lg:grid-cols-[minmax(0,1fr)_304px] lg:gap-11">
        <div>
          <CalendarBar
            title={yearTitle(loading?.year ?? year, view, accrual)}
            year={loading?.year ?? year}
            view={view}
            accrual={accrual}
            todayKey={todayKey}
            balance={balance}
            balanceWindow={balanceWindow}
            usedKinds={usedKinds}
            eves={settings.evesAreFullDaysOff}
            halfDays={halfDays}
            onStep={stepYear}
            onView={changeView}
            onList={goToList}
          />
          {holidayWarning && <InlineError className="mb-5">{holidayWarning}</InlineError>}
          <YearGrid
            months={months}
            dayMap={dayMap}
            todayKey={todayKey}
            highlight={highlight}
            arriving={arriving}
            dimmed={loading !== null}
            onPickDate={onPickDate}
            onPointDate={pointDate}
          />
        </div>

        <section aria-labelledby="vacations">
          <h2 ref={listHeading} id="vacations" tabIndex={-1} className="settle mb-4 scroll-mt-4 text-[22px] leading-[34px] [--delay:80ms]">Din ledighet</h2>
          {listed.length > 0 ? (
            <VacationList periods={listed} todayKey={todayKey} arriving={arriving === entrance ? arriving : null} onHighlight={pointer.set} onOpen={(period) => openDialog({ kind: "edit", period })} />
          ) : (
            <p className="settle text-ink-mute [--delay:120ms]">Tryck på en dag i kalendern för att planera din första ledighet.</p>
          )}
          {saves.length + expiries.length > 0 && (
            <ul className="settle mt-3.5 grid gap-2 border-t border-hairline pt-4 text-[15px] text-ink-mute [--delay:120ms]">
              {saves.map((line) => (
                <SavedLine
                  key={line.year}
                  line={line}
                  title={titleOf}
                  onChange={() => openDialog({ kind: "save", year: line.year, from: "list" })}
                  onAnswer={async (days) => {
                    const error = await saveLeftover(line.year, { days, expiryDate: yearBatch(line.year, accrual).expiryDate, follows: false })
                    if (error) return onError(error)
                    // The buttons go away with the question.
                    listHeading.current?.focus({ preventScroll: true })
                  }}
                />
              ))}
              {expiries.map((e) => (
                <li key={e.poolId} className="flex items-baseline gap-2.5">
                  <Swatch kind={e.pool} className="size-[11px] rounded-[3px]" />
                  {expiryLine(e)}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {dialog?.kind === "plan" && dialogProps && (
        <PlanDialog
          key={dialog.id}
          {...dialogProps}
          finalFocus={finalFocus}
          date={dialog.date}
          start={showsToday ? todayKey : startKey}
          shown={{ startKey, endKey }}
          months={loadedMonths(year, accrual)}
          onPlan={async (input) => {
            const result = await run(() => planRangeAction(input))
            if ("error" in result) return result.error
            closeDialog()
            setArriving(staggered(result.days.map((d) => d.date), { start: ARRIVE_AFTER_MS }))
            showToast({
              text: `${input.label ?? "Ledigheten"} är planerad.`,
              undo: undo(() => saveVacationAction({ expected: result.days, next: [] })),
            })
            return null
          }}
          onMark={async (date, kind, done) => {
            const result = await run(() => setDayMarkAction({ date, kind }))
            if ("error" in result) return result.error
            closeDialog()
            showToast({ text: done, undo: undo(() => setDayMarkAction({ date, kind: result.previous })) })
            return null
          }}
        />
      )}
      {dialog?.kind === "edit" && dialogProps && (
        <EditDialog
          key={dialog.id}
          {...dialogProps}
          finalFocus={finalFocus}
          period={dialog.period}
          onSave={async (expected, next, label) => {
            const result = await run(() => saveVacationAction({ expected, next }))
            if ("error" in result) {
              // It may have been changed somewhere else: show how it is now, for when the dialog is opened again.
              void reload()
              return result.error
            }
            closeDialog()
            const parts = partsOf(next, dayMap).length
            showToast({
              text: next.length === 0 ? `${label ?? "Ledigheten"} är borttagen.` : parts > 1 ? splitToast(label, parts) : "Ändringarna är sparade.",
              undo: undo(() => saveVacationAction({ expected: next, next: expected, restore: result.restore })),
            })
            return null
          }}
        />
      )}
      {dialog?.kind === "save" && dialogProps && (
        <SaveDialog
          key={dialog.id}
          {...dialogProps}
          finalFocus={finalFocus}
          year={dialog.year}
          from={dialog.from}
          onSave={async (to) => {
            const error = await saveLeftover(dialog.year, to)
            if (!error) closeDialog()
            return error
          }}
        />
      )}
      {dialog?.kind === "settings" && dialogProps && (
        <SettingsDialog
          key={dialog.id}
          {...dialogProps}
          finalFocus={finalFocus}
          onSave={async (input) => {
            // Another start of the vacation year can mean another view, and another year that contains today.
            const start = accrualOf(input)
            const moved = start.month !== accrual.month || start.day !== accrual.day
            const nextView: ViewMode = hasOwnVacationYear(start) ? "accrual" : "calendar"
            const then = moved ? { view: nextView, year: showsToday ? defaultYear(nextView, start, todayKey) : year } : undefined
            const result = await run(() => saveSettingsAction(input), then)
            if ("error" in result) return result
            closeDialog()
            showToast({ text: "Inställningarna är sparade." })
            return null
          }}
        />
      )}
      <Toast message={toast.message} onHide={hideToast} onGone={toast.remove} />
    </div>
  )
}
