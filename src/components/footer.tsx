import Link from "next/link"
import { currentYearStockholm } from "@/lib/stockholm"

const LINK = "underline-offset-4 hover:underline"

/** The bottom of the public pages. */
export function Footer() {
  return (
    <footer className="flex flex-wrap justify-between gap-x-6 gap-y-2 px-5 pb-8 text-[15px] text-ink-mute sm:px-9">
      <span>
        © {currentYearStockholm()}{" "}
        <a href="https://emilcarlsson.se" target="_blank" rel="noopener noreferrer" className={LINK}>Emil Carlsson</a>
      </span>
      <span className="flex flex-wrap gap-x-6 gap-y-2">
        <Link href="/privacy" className={LINK}>Integritet</Link>
        <Link href="/terms" className={LINK}>Villkor</Link>
        <a href="https://github.com/carlssonemil/ledig" target="_blank" rel="noopener noreferrer" className={LINK}>GitHub</a>
      </span>
    </footer>
  )
}
