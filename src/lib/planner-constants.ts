/**
 * Weekdays in display order, Monday first, as JS `Date#getDay()` numbers (0 = Sunday), which is how
 * `user_settings.working_days` stores them.
 */
export const WEEKDAYS: readonly number[] = [1, 2, 3, 4, 5, 6, 0]

/** Monday to Friday. */
export const DEFAULT_WORKING_DAYS: readonly number[] = [1, 2, 3, 4, 5]
