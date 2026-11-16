import { useState } from "react"

/** The latest non-null value; keeps showing it while the thing it feeds (popover, drawer) animates out. */
export function useLastDefined<T>(value: T | null): T | null {
  const [last, setLast] = useState(value)
  if (value !== null && value !== last) setLast(value)
  return value ?? last
}
