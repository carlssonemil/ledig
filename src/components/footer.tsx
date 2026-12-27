import Link from "next/link"
import { LanguageSelect } from "@/components/language-select"
import type { Copy } from "@/lib/copy/sv"
import { currentYearStockholm } from "@/lib/stockholm"

const LINK = "underline-offset-4 hover:underline"

/** The bottom of the public pages. On a phone the links have a row to themselves, above the rest. */
export function Footer({ copy }: { copy: Copy }) {
  return (
    <footer className="grid grid-cols-[1fr_auto] items-center gap-x-6 px-5 pb-5 text-[15px] text-ink-mute sm:flex sm:px-9">
      <span className="sm:mr-auto">
        © {currentYearStockholm()}{" "}
        <a href="https://emilcarlsson.se" target="_blank" rel="noopener noreferrer" className={LINK}>Emil Carlsson</a>
      </span>
      <span className="col-span-2 row-start-1 flex min-h-11 flex-wrap items-center gap-x-6 gap-y-2">
        <Link href="/privacy" className={LINK}>{copy.site.privacy}</Link>
        <Link href="/terms" className={LINK}>{copy.site.terms}</Link>
        <a href="https://github.com/carlssonemil/ledig" target="_blank" rel="noopener noreferrer" className={LINK}>GitHub</a>
      </span>
      <LanguageSelect />
    </footer>
  )
}
