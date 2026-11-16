export type BlockedPool = { poolId: string; label: string; dates: string[] }

const MAX_LISTED_DATES = 10

/** "5 jan, 6 jan ... och 4 till" */
export function formatDateList(dates: string[], max = MAX_LISTED_DATES): string {
  const MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"]
  const fmt = (k: string) => `${Number(k.slice(8, 10))} ${MONTHS[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`
  const shown = dates.slice(0, max).map(fmt).join(", ")
  return dates.length > max ? `${shown} och ${dates.length - max} till` : shown
}

/** Swedish explanation for pools that cannot be deleted because days are still planned on them. */
export function blockedPoolsMessage(blocked: BlockedPool[]): string {
  const parts = blocked.map((b) => `"${b.label}" (${formatDateList(b.dates)})`)
  const lead =
    blocked.length === 1
      ? "Poolen kan inte tas bort eftersom den har planerade dagar: "
      : "Poolerna kan inte tas bort eftersom de har planerade dagar: "
  return `${lead}${parts.join("; ")}. Ta bort eller flytta de planerade dagarna först.`
}
