import { Pencil } from "lucide-react"
import { arrivalStyle, type Arriving } from "@/components/months"
import { cn } from "@/lib/utils"
import { useCopy } from "@/lib/copy/provider"
import type { Period } from "@/lib/planning-view"

/** One row per vacation. Without `onOpen` it's a plain list that can't be pressed. */
export function VacationList({ periods, todayKey, arriving, onOpen, onHighlight }: {
  periods: Period[]
  todayKey?: string
  /** Days arriving with the page: a vacation follows its first one. */
  arriving?: Arriving | null
  onOpen?: (period: Period) => void
  onHighlight?: (period: Period | null) => void
}) {
  const copy = useCopy()
  return (
    <ul className="grid gap-1">
      {periods.map((p) => {
        const first = arriving && p.dates.find((d) => arriving.has(d))
        const past = !!todayKey && p.end < todayKey
        const content = (
          <>
            <span aria-hidden className="row-span-2 flex flex-col overflow-hidden rounded-[3px]">
              {p.kinds.map((k) => (
                <i key={k.pool} className={`kind-${k.pool} min-h-1 bg-(--kind)`} style={{ flexGrow: k.days }} />
              ))}
            </span>
            <span className={cn("truncate font-semibold tracking-[-0.025em]", past && "text-ink-mute")}>{p.label ?? copy.unnamed}</span>
            <span className="text-ink-mute">{copy.dateSpan(p.start, p.end)}</span>
            <span className="text-[15px] text-ink-mute">{p.kinds.map((k) => copy.ofKind(k.pool, k.days)).join(", ")}</span>
          </>
        )
        const className = "-mx-2.5 grid w-[calc(100%+20px)] grid-cols-[5px_minmax(0,1fr)_auto] gap-x-3 gap-y-px rounded-[14px] p-2.5 text-left"
        return (
          <li key={p.id} className={first ? "settle" : undefined} style={first ? arrivalStyle(arriving, first) : undefined}>
            {onOpen ? (
              <button
                type="button"
                aria-haspopup="dialog"
                data-vacation={p.id}
                className={cn(className, "group transition-colors hover:bg-cell-empty focus-visible:bg-cell-empty")}
                onClick={() => onOpen(p)}
                onMouseEnter={() => onHighlight?.(p)}
                onMouseLeave={() => onHighlight?.(null)}
                onKeyUp={(e) => e.key === "Tab" && onHighlight?.(p)}
                onBlur={() => onHighlight?.(null)}
              >
                {content}
                <Pencil
                  aria-hidden
                  className="size-[15px] self-center justify-self-end text-ink-mute lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100"
                />
              </button>
            ) : (
              <div className={className}>{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
