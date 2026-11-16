/** Swedish calendar names, one copy for the whole planning UI. Index = JS `Date#getDay()` / 0-based month. */

export const DOW_FULL = ["Söndag", "Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag"] as const
export const DOW_SHORT = ["sön", "mån", "tis", "ons", "tor", "fre", "lör"] as const
/** Monday-first column headings of the month grid. */
export const WEEKDAY_HEADINGS = ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"] as const

export const MONTH_NAMES = [
  "Januari", "Februari", "Mars", "April", "Maj", "Juni",
  "Juli", "Augusti", "September", "Oktober", "November", "December",
] as const
export const MONTH_ABBR = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"] as const

/** "november" for index 10. */
export const monthNameLower = (month: number) => MONTH_NAMES[month].toLowerCase()
