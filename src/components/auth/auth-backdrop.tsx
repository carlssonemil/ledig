"use client"

import { useSyncExternalStore } from "react"

const CELL = 26
const GAP = 6
/** Extra on every side for the tilt and the negative inset, so no corner shows an edge. */
const BLEED = 160
/** Used for the server render and the first client render, before the viewport is measured. */
const SERVER_SIZE = "58x38"

/** Deterministic (server and client agree) pick of a day-cell look for position i. */
function pick(i: number): string {
  let h = Math.imul(i + 1, 2654435761) >>> 0
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0
  h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0
  const r = (h ^ (h >>> 16)) % 100
  if (r < 62) return "var(--cell-empty)"
  if (r < 76) return "var(--cell-normal)"
  if (r < 84) return "var(--cell-stored)"
  if (r < 91) return "var(--cell-extra)"
  return "repeating-linear-gradient(135deg, var(--cell-holiday-a) 0 3px, var(--cell-holiday-b) 3px 6px)"
}

/** "columns x rows" needed to cover the current viewport (a string so React compares it by value). */
function readSize(): string {
  const cols = Math.ceil((window.innerWidth + BLEED * 2) / (CELL + GAP))
  const rows = Math.ceil((window.innerHeight + BLEED * 2) / (CELL + GAP))
  return `${cols}x${rows}`
}

function subscribe(onChange: () => void) {
  window.addEventListener("resize", onChange)
  return () => window.removeEventListener("resize", onChange)
}

/** Decorative year-grid texture behind the auth card: faded day cells, as many as the viewport needs, dissolving toward the centre. */
export function AuthBackdrop() {
  const size = useSyncExternalStore(subscribe, readSize, () => SERVER_SIZE)
  const [cols, rows] = size.split("x").map(Number)

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [mask-image:radial-gradient(ellipse_at_center,transparent_22%,#000_85%)]"
    >
      <div
        className="absolute top-1/2 left-1/2 grid -translate-x-1/2 -translate-y-1/2 -rotate-3 justify-center opacity-30"
        style={{ gridTemplateColumns: `repeat(${cols}, ${CELL}px)`, gap: GAP }}
      >
        {Array.from({ length: cols * rows }, (_, i) => (
          <i key={i} className="rounded-[17%]" style={{ height: CELL, background: pick(i) }} />
        ))}
      </div>
    </div>
  )
}
