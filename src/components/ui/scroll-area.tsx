"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowDown } from "lucide-react"
import { cn } from "@/lib/utils"

/** A heading this close to the bottom edge counts as not seen yet, because what belongs to it is still hidden. */
const NEAR_EDGE = 90
/** So little left that there is nothing to tell about. */
const SLACK = 12

/** The headings that aren't seen yet: "Arbetsdagar, halvdagar". Two are enough to say what's coming. */
export const comingUp = (headings: string[]) => headings.slice(0, 2).map((h, i) => (i === 0 ? h : h[0].toLowerCase() + h.slice(1))).join(", ")

function unseen(box: HTMLElement): HTMLElement[] {
  const edge = box.getBoundingClientRect().bottom - NEAR_EDGE
  return [...box.querySelectorAll("h3")].filter((h) => h.getBoundingClientRect().bottom > edge)
}

/**
 * The scrolling part of a dialog. While there is more below, the bottom fades out, and a button says which headings
 * (`h3`) come next and goes there. It isn't a tab stop: with the keyboard, the fields scroll into view by themselves.
 */
export function ScrollArea({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  const [next, setNext] = useState("")

  const measure = useCallback(() => {
    const el = box.current
    if (!el) return
    const left = el.scrollHeight - el.clientHeight - el.scrollTop > SLACK
    setMore(left)
    const headings = left ? unseen(el) : []
    setNext(comingUp(headings.map((h) => h.textContent ?? "")))
  }, [])

  useEffect(() => {
    const observer = new ResizeObserver(measure)
    if (box.current) observer.observe(box.current)
    if (content.current) observer.observe(content.current)
    return () => observer.disconnect()
  }, [measure])

  const goOn = () => {
    const el = box.current
    const first = el && unseen(el)[0]
    if (!first) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const top = el.scrollTop + first.getBoundingClientRect().top - el.getBoundingClientRect().top - 16
    el.scrollTo({ top, behavior: still ? "auto" : "smooth" })
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div ref={box} onScroll={measure} className={cn("min-h-0 flex-1 scroll-pb-16 overflow-x-hidden overflow-y-auto", className)}>
        <div ref={content}>{children}</div>
      </div>
      <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-surface to-transparent transition-opacity", !more && "opacity-0")} />
      {next && (
        <button
          type="button"
          tabIndex={-1}
          // Focus stays where it was: the button is gone once it has done its job.
          onMouseDown={(e) => e.preventDefault()}
          onClick={goOn}
          className="enter absolute bottom-3 left-1/2 flex max-w-[calc(100%-40px)] -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-sm font-medium text-surface"
        >
          <span className="truncate">{next}</span>
          <ArrowDown aria-hidden className="size-4 shrink-0" />
        </button>
      )}
    </div>
  )
}
