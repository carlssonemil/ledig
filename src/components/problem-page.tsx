import type { ReactNode } from "react"
import { TopBar } from "@/components/brand"
import { DayWord, type Word } from "@/components/day-word"

/** A whole page with one message and a way out. */
export function ProblemPage({ word, title, text, children }: { word: Word; title: string; text: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1440px]">
      <TopBar />
      <main className="grid justify-items-center gap-8 px-5 pt-6 pb-16 text-center sm:gap-11 sm:pt-11">
        <DayWord word={word} />
        <div className="grid justify-items-center gap-6">
          <div className="settle grid justify-items-center gap-3">
            <h1 className="text-[32px] leading-[1.12] sm:text-[38px]">{title}</h1>
            <p className="max-w-[38ch] text-ink-mute">{text}</p>
          </div>
          <div className="settle [--delay:50ms]">{children}</div>
        </div>
      </main>
    </div>
  )
}
