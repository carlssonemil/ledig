import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

/** ‹ apr 2026 – mar 2027 › : steps the viewed year (or accrual year). */
export function YearNav({
  rangeLabel,
  onPrev,
  onNext,
  disabled,
}: {
  rangeLabel: string
  onPrev: () => void
  onNext: () => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-center gap-0.5">
      <Button variant="ghost" size="icon-sm" aria-label="Föregående år" onClick={onPrev} disabled={disabled}>
        <ChevronLeft className="size-4" />
      </Button>
      <span className="min-w-[8.5rem] text-center text-[13px] whitespace-nowrap text-ink">{rangeLabel}</span>
      <Button variant="ghost" size="icon-sm" aria-label="Nästa år" onClick={onNext} disabled={disabled}>
        <ChevronRight className="size-4" />
      </Button>
    </div>
  )
}
