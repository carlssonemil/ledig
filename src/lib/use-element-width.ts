"use client"

import { useCallback, useState, useSyncExternalStore } from "react"

/**
 * The width of an element, kept current with a ResizeObserver. Use the returned callback as the element's `ref`.
 * Until the element is mounted (and on the server) it reports `fallback`.
 */
export function useElementWidth(fallback: number): [(el: HTMLElement | null) => void, number] {
  const [el, setEl] = useState<HTMLElement | null>(null)
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!el) return () => {}
      const observer = new ResizeObserver(onChange)
      observer.observe(el)
      return () => observer.disconnect()
    },
    [el],
  )
  const width = useSyncExternalStore(
    subscribe,
    () => el?.clientWidth || fallback,
    () => fallback,
  )
  return [setEl, width]
}
