import { POOL_LABELS } from "@/lib/planning-utils"

const SWATCH = 12

const HATCH =
  "repeating-linear-gradient(135deg, var(--cell-holiday-a) 0 3px, var(--cell-holiday-b) 3px 6px)"

const ITEMS = [
  { label: POOL_LABELS.normal, style: { background: "var(--cell-normal)" } },
  { label: POOL_LABELS.stored, style: { background: "var(--cell-stored)" } },
  { label: POOL_LABELS.extra, style: { background: "var(--cell-extra)" } },
  { label: "Helgdag", style: { background: HATCH, boxShadow: "inset 0 0 0 1px var(--cell-holiday-border)" } },
  { label: "Halvdag", style: { background: "linear-gradient(135deg, var(--cell-empty) 50%, var(--cell-normal) 50%)" } },
  {
    label: "Idag",
    style: { background: "var(--cell-empty)", boxShadow: "0 0 0 1.5px var(--bg), 0 0 0 3px var(--ink)" },
  },
] as const

export function LegendBar() {
  return (
    <div className="overflow-x-auto py-1">
      <ul className="flex min-w-max items-center gap-x-5 text-[12.5px] text-ink-mute">
        {ITEMS.map((item) => (
          <li key={item.label} className="flex items-center gap-2 whitespace-nowrap">
            <span
              aria-hidden="true"
              className="inline-block flex-shrink-0 rounded-[4px]"
              style={{ width: SWATCH, height: SWATCH, ...item.style }}
            />
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
