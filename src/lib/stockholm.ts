const formatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Stockholm",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** Today's date in Europe/Stockholm as YYYY-MM-DD. Pass `now` for tests. */
export function todayStockholm(now: Date = new Date()): string {
  return formatter.format(now)
}

export function currentYearStockholm(now: Date = new Date()): number {
  return Number(todayStockholm(now).slice(0, 4))
}
