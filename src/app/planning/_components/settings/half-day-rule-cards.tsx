"use client"

import { useId, useRef } from "react"
import type { HalfDayRule } from "@/lib/holidays"
import { HALF_DAY_RULE_OPTIONS } from "@/lib/planner-constants"
import { cn } from "@/lib/utils"

const SUMMARY: Record<HalfDayRule, string> = {
  before_all: "Dagen före varje röd dag.",
  before_select: "Julafton, nyårsafton och midsommarafton m.fl.",
  manual: "Du markerar halvdagar själv.",
}

type CellKind = "plain" | "half" | "holiday"
type Example = { cells: Array<{ kind: CellKind; label: string }>; text: string }

/** A worked example per rule, drawn with the year grid's own cell looks. */
const EXAMPLE: Record<HalfDayRule, Example> = {
  before_all: {
    cells: [
      { kind: "plain", label: "Tis 12" },
      { kind: "half", label: "Ons 13" },
      { kind: "holiday", label: "Tor 14" },
    ],
    text: "Onsdag blir halvdag (0,5) eftersom torsdag är Kristi himmelsfärdsdag.",
  },
  before_select: {
    cells: [
      { kind: "plain", label: "Tor 18" },
      { kind: "half", label: "Fre 19" },
      { kind: "holiday", label: "Lör 20" },
    ],
    text: "Midsommarafton är en halvdag. Samma sak gäller julafton och nyårsafton.",
  },
  manual: { cells: [], text: "Öppna en dag i planeringen och slå på Halvdag när du vill dra 0,5 dag." },
}

const CELL_BACKGROUND: Record<CellKind, string> = {
  plain: "var(--cell-empty)",
  half: "linear-gradient(135deg, var(--cell-empty) 50%, var(--cell-normal) 50%)",
  holiday: "repeating-linear-gradient(135deg, var(--cell-holiday-a) 0 3px, var(--cell-holiday-b) 3px 6px)",
}

interface HalfDayRuleCardsProps {
  value: HalfDayRule
  onChange: (value: HalfDayRule) => void
  "aria-label"?: string
  "aria-labelledby"?: string
}

/** The three half-day rules as radio cards: the chosen one opens up with its full text and an example, the others stay one line. */
export function HalfDayRuleCards({ value, onChange, ...aria }: HalfDayRuleCardsProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const uid = useId()
  const options = HALF_DAY_RULE_OPTIONS

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : null
    const jump = e.key === "Home" ? 0 : e.key === "End" ? options.length - 1 : null
    const next = step !== null ? (i + step + options.length) % options.length : jump
    if (next === null) return
    e.preventDefault()
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div role="radiogroup" className="flex flex-col gap-2" {...aria}>
      {options.map((option, i) => {
        const selected = option.value === value
        const example = EXAMPLE[option.value]
        const titleId = `${uid}-${option.value}-title`
        const descId = `${uid}-${option.value}-desc`
        const exampleId = `${uid}-${option.value}-example`
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-labelledby={titleId}
            aria-describedby={selected ? `${descId} ${exampleId}` : descId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "flex w-full cursor-pointer items-start gap-3 rounded-[14px] border px-3.5 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent",
              selected ? "border-[1.5px] border-accent px-[13.5px] py-[11.5px]" : "border-hairline hover:border-hairline-strong",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "relative mt-0.5 size-[18px] shrink-0 rounded-full border-[1.5px]",
                selected ? "border-accent after:absolute after:inset-[3px] after:rounded-full after:bg-accent" : "border-hairline-strong",
              )}
            />
            <span className="block min-w-0 flex-1">
              <span id={titleId} className="block text-sm font-semibold text-ink">{option.label}</span>
              <span id={descId} className="mt-0.5 block text-[13px] leading-snug font-medium text-ink-mute">
                {selected ? option.description : SUMMARY[option.value]}
              </span>
              {selected && (
                <span className="mt-3 flex flex-col gap-2 border-t border-hairline pt-3" data-slot="rule-example">
                  {example.cells.length > 0 && (
                    <span className="flex items-end gap-3.5">
                      {example.cells.map((cell) => (
                        <span key={cell.label} className="flex min-w-10 flex-col items-center gap-1 text-[11px] font-medium text-ink-mute">
                          <span aria-hidden className="block size-7 rounded-[5px]" style={{ background: CELL_BACKGROUND[cell.kind] }} />
                          {cell.label}
                        </span>
                      ))}
                    </span>
                  )}
                  <span id={exampleId} className="block text-xs leading-snug font-medium text-ink-mute">
                    {example.text}
                  </span>
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
