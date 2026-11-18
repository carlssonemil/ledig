import { PoolSwatch } from "@/components/pool-swatch"
import type { PoolType } from "@/lib/day-map"

export interface TipCardProps {
  /** Serif heading: a date or a break name. */
  title: string
  /** Muted line under the heading: a holiday or a date range. */
  subtitle?: string
  pool?: { type: PoolType; name: string; /** Right-aligned, e.g. "halv dag" or "10 dagar". */ note?: string }
  /** Free text at the bottom, e.g. the break's label. */
  footer?: string
}

/** Content of a hover tooltip: heading, optional pool row (swatch + name + note) and optional footer. */
export function TipCard({ title, subtitle, pool, footer }: TipCardProps) {
  return (
    <div className="min-w-44 tabular-nums">
      <div className="px-3 pt-2.5 pb-2">
        <p className="font-serif text-base leading-tight">{title}</p>
        {subtitle && <p className="mt-0.5 text-ink-mute">{subtitle}</p>}
      </div>
      {pool && (
        <div className="flex items-center gap-2 border-t border-hairline px-3 py-2 font-semibold">
          <PoolSwatch pool={pool.type} />
          {pool.name}
          {pool.note && <span className="ml-auto pl-3 font-medium text-ink-mute">{pool.note}</span>}
        </div>
      )}
      {footer && <p className="-mt-0.5 px-3 pb-2.5 text-ink-mute">{footer}</p>}
    </div>
  )
}
