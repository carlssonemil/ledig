"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { InlineError } from "@/components/ui/inline-error"
import { NumberField } from "@/components/ui/number-field"
import { Segmented } from "@/components/ui/segmented"
import { Swatch } from "@/components/ui/swatch"
import { Switch } from "@/components/ui/switch"
import { TextField } from "@/components/ui/text-field"
import { daysInYear, yearOf } from "@/lib/annual-days"
import { useCopy } from "@/lib/copy/provider"
import { lawLimit, roomIn, shownLabel } from "@/lib/saved-days"
import { batchName, checkSettings, withDraftYears, type BatchDraft } from "@/lib/settings-check"
import { followingDays } from "@/lib/settings-draft"
import { MAX_ANNUAL_DAYS, MAX_LABEL_LENGTH } from "@/lib/validation"
import { Help, Row, Section, type FieldsProps } from "./section"

const TYPES = ["stored", "extra"] as const
const MAX_BATCH_DAYS = 1000

/** Whether leftover days are saved automatically, and how many. */
function AutoSaveFields({ draft, onChange, todayKey }: Pick<FieldsProps, "draft" | "onChange" | "todayKey">) {
  const say = useCopy().settings
  const id = useId()
  const year = yearOf(todayKey, { month: draft.accrualMonth, day: draft.accrualDay })
  const law = lawLimit(daysInYear(draft.annual[0].days, draft.annual, year))
  return (
    <>
      <Row>
        <div>
          <p id={id} className="font-medium">{say.autoSave}</p>
          <Help>{say.autoSaveHelp}</Help>
        </div>
        <Switch labelledBy={id} checked={draft.autoSave} onChange={(autoSave) => onChange({ ...draft, autoSave })} />
      </Row>
      {draft.autoSave && (
        <Row>
          <div>
            <p className="font-medium">{say.limit}</p>
            <Help>{say.limitHelp}</Help>
          </div>
          {/* The law's number isn't saved, so that it follows when the days per year change. */}
          <NumberField label={say.limit} value={draft.autoSaveLimit ?? law} min={0} max={MAX_ANNUAL_DAYS} onChange={(value) => onChange({ ...draft, autoSaveLimit: value === law ? null : value })} />
        </Row>
      )}
    </>
  )
}

/** Saved and extra days. Each batch is a row that opens for editing; one at a time. `autoSave` adds the choices about leftover days. */
export function BatchFields({ draft, onChange, current, todayKey, problem, title, help, autoSave = false }: FieldsProps & { title: string; help?: string; autoSave?: boolean }) {
  const copy = useCopy()
  const say = copy.settings
  const { batches } = draft
  // The position identifies a batch, since a new one has no id yet.
  const [editing, setEditing] = useState<number | null>(null)
  const [blocked, setBlocked] = useState<string | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const focusNext = useRef<string | null>(null)

  useEffect(() => {
    if (!focusNext.current) return
    list.current?.querySelector<HTMLElement>(focusNext.current)?.focus()
    focusNext.current = null
  })

  const edit = (index: number | null, focus: string) => {
    setEditing(index)
    setBlocked(null)
    focusNext.current = focus
  }
  const poolOf = (b: BatchDraft) => current.pools.find((p) => p.id === b.id)
  /** One that follows its year shows what it gets with the other choices in the dialog. */
  const daysOf = (b: BatchDraft) => {
    const pool = b.follows ? poolOf(b) : undefined
    return pool ? followingDays(draft, pool, current, todayKey) : b.dayCount
  }
  // From here on it no longer follows its year.
  const change = (index: number, part: Partial<BatchDraft>) =>
    onChange({ ...draft, batches: batches.map((b, i) => (i === index ? { ...b, dayCount: daysOf(b), follows: false, ...part } : b)) })

  const add = () => {
    onChange({ ...draft, batches: [...batches, { id: null, poolType: "stored", label: null, dayCount: 1, expiryDate: null, follows: false }] })
    edit(batches.length, "input")
  }
  const remove = (index: number) => {
    const { id } = batches[index]
    const next = { ...draft, batches: batches.filter((_, i) => i !== index), removed: id ? [...draft.removed, id] : draft.removed }
    const found = checkSettings(copy, next, current)
    if (found?.batchId && found.batchId === id) return setBlocked(found.error)
    onChange(next)
    edit(null, "[data-add]")
  }

  const row = (b: BatchDraft, i: number) => {
    const days = daysOf(b)
    if (b.follows && days === 0) return null
    const from = poolOf(b)?.savedFrom
    const named = { ...b, savedFrom: from }
    const name = batchName(copy, named)
    const used = b.id ? current.planned.filter((p) => p.poolId === b.id).length : 0
    const error = editing === i && blocked ? blocked : problem?.batchId && problem.batchId === b.id ? problem.error : null
    if (editing !== i) {
      return (
        <div key={i} className="border-hairline [&+&]:border-t">
          <Row>
            <Swatch kind={b.poolType} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{name}</p>
              <Help>{copy.countDays(days)}, {b.follows ? say.savedAutomatically : b.expiryDate ? say.expiresOn(b.expiryDate) : say.neverExpires}</Help>
            </div>
            <Button variant="icon" data-edit={i} aria-label={say.changeBatch(name)} onClick={() => edit(i, "input")}>
              <Pencil aria-hidden />
            </Button>
          </Row>
          {error && <InlineError className="pb-3">{error}</InlineError>}
        </div>
      )
    }
    return (
      <div key={i} role="group" aria-label={name} className="panel my-3 grid gap-3.5 rounded-lg p-4">
        {b.id === null && (
          <Segmented
            label={say.kind}
            value={b.poolType}
            options={TYPES.map((value) => ({ value, label: copy.kinds[value].title, icon: <Swatch kind={value} /> }))}
            onChange={(poolType) => change(i, { poolType })}
          />
        )}
        <TextField
          label={say.name}
          placeholder={b.poolType === "stored" ? say.storedExample : say.extraExample}
          autoComplete="off"
          maxLength={MAX_LABEL_LENGTH}
          value={shownLabel(copy, named) ?? ""}
          onChange={(e) => change(i, { label: e.target.value || null })}
        />
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3.5 sm:gap-x-5">
          <div className="grid content-start gap-[7px]">
            <p aria-hidden className="text-[15px] font-medium">{copy.days}</p>
            <div className="flex h-[46px] items-center">
              <NumberField
                label={copy.days}
                value={days}
                min={Math.max(1, used)}
                max={from ? Math.max(days, roomIn(from, { pools: withDraftYears(current.pools, draft.annual), planned: current.planned, settings: draft })) : MAX_BATCH_DAYS}
                onChange={(dayCount) => change(i, { dayCount })}
              />
            </div>
          </div>
          <TextField
            label={copy.expires}
            type="date"
            min="2000-01-01"
            max="2100-12-31"
            value={b.expiryDate ?? ""}
            onChange={(e) => change(i, { expiryDate: e.target.value || null })}
          />
        </div>
        {used > 0 && days <= used && !error && <Help>{say.plannedFrom(used)}</Help>}
        {error && <InlineError>{error}</InlineError>}
        <div className="flex items-center justify-between">
          <Button variant="soft" className="px-4" onClick={() => remove(i)}><Trash2 aria-hidden />{say.remove}</Button>
          <Button onClick={() => edit(null, `[data-edit="${i}"]`)}>{say.done}</Button>
        </div>
      </div>
    )
  }

  const rows = batches.map(row)
  return (
    <Section title={title} help={help}>
      {autoSave && <AutoSaveFields draft={draft} onChange={onChange} todayKey={todayKey} />}
      <div ref={list}>
        {/* Saved days first, like everywhere else. */}
        {TYPES.flatMap((type) => rows.filter((_, i) => batches[i].poolType === type))}
        <button type="button" data-add onClick={add} className="flex h-[46px] items-center gap-2 font-medium underline-offset-4 hover:underline">
          <Plus aria-hidden className="size-[17px]" />
          {say.add}
        </button>
      </div>
    </Section>
  )
}
