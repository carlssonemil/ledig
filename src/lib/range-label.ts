import { format, parseISO } from "date-fns"
import { sv } from "date-fns/locale"

/** "6 juli – 24 juli 2026"; the start repeats its year only when the range crosses a year boundary. */
export function formatRangeLabel(from: string, to: string | null): string {
  const start = parseISO(from)
  if (!to) return `${format(start, "d MMMM", { locale: sv })} – …`
  const end = parseISO(to)
  const startFormat = start.getFullYear() === end.getFullYear() ? "d MMMM" : "d MMMM yyyy"
  return `${format(start, startFormat, { locale: sv })} – ${format(end, "d MMMM yyyy", { locale: sv })}`
}
