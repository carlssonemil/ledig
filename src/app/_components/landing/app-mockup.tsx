import { cellClassName, cellStyle, type CellVisual } from "@/lib/day-labels"

const YEAR = 2026
const MONTH_NAMES = ["Januari", "Februari", "Mars", "April", "Maj", "Juni", "Juli", "Augusti", "September", "Oktober", "November", "December"]

type CellState = "normal" | "stored" | "extra" | "holiday" | "half"

const DEMO: Record<string, CellState> = {
  "2026-01-01": "holiday",
  "2026-02-23": "normal", "2026-02-24": "normal", "2026-02-25": "normal", "2026-02-26": "normal", "2026-02-27": "normal",
  "2026-04-02": "normal",
  "2026-04-03": "holiday", "2026-04-06": "holiday",
  "2026-05-01": "holiday", "2026-05-14": "holiday",
  "2026-05-15": "normal",
  "2026-06-06": "holiday",
  "2026-06-19": "half",
  "2026-07-06": "normal", "2026-07-07": "normal", "2026-07-08": "normal", "2026-07-09": "normal", "2026-07-10": "normal",
  "2026-07-13": "normal", "2026-07-14": "normal", "2026-07-15": "normal", "2026-07-16": "normal", "2026-07-17": "normal",
  "2026-07-20": "stored", "2026-07-21": "stored", "2026-07-22": "stored", "2026-07-23": "stored", "2026-07-24": "stored",
  "2026-12-21": "extra", "2026-12-22": "extra", "2026-12-23": "extra",
  "2026-12-24": "holiday",
  "2026-12-25": "holiday",
  "2026-12-28": "normal", "2026-12-29": "normal", "2026-12-30": "normal",
  "2026-12-31": "half",
}

function pad(n: number) {
  return String(n).padStart(2, "0")
}

function visualFor(state: CellState | undefined, isWeekend: boolean): CellVisual {
  if (state === "holiday") return { kind: "holiday" }
  if (state === "half") return { kind: "split", pool: "normal" }
  if (state) return { kind: "filled", pool: state }
  return isWeekend ? { kind: "weekend" } : { kind: "empty" }
}

function StaticMonthGrid({ month }: { month: number }) {
  const daysInMonth = new Date(YEAR, month + 1, 0).getDate()
  const offset = (new Date(YEAR, month, 1).getDay() + 6) % 7

  return (
    <div>
      <p className="mb-2 text-left font-serif text-[15px] font-medium tracking-[-0.01em] text-ink">{MONTH_NAMES[month]}</p>
      <div className="grid grid-cols-7 gap-[3px]">
        {Array.from({ length: offset }, (_, i) => (
          <div key={`e-${i}`} className="aspect-square" />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1
          const dateStr = `${YEAR}-${pad(month + 1)}-${pad(day)}`
          const dow = (new Date(YEAR, month, day).getDay() + 6) % 7
          const visual = visualFor(DEMO[dateStr], dow >= 5)

          return (
            <div
              key={dateStr}
              className={cellClassName("mini-cell", visual, { today: false, past: false })}
              style={cellStyle(visual)}
            />
          )
        })}
      </div>
    </div>
  )
}

/** Static demo year rendered with the same cell colors as /planning. */
export function AppMockup() {
  return (
    <div className="grid w-full grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-6" aria-hidden="true">
      {Array.from({ length: 12 }, (_, m) => (
        <StaticMonthGrid key={m} month={m} />
      ))}
    </div>
  )
}
