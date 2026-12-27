"use client"

import "./globals.css"
import { useSyncExternalStore } from "react"
import { LANGUAGE_COOKIE, pickLanguage, type Language } from "@/lib/copy/language"
import { CopyProvider } from "@/lib/copy/provider"
import ErrorPage from "./error"

const never = () => () => {}
/** The same choice as on the server, which can't be asked now. */
const browserLanguage = (): Language =>
  pickLanguage(document.cookie.match(new RegExp(`(?:^|; )${LANGUAGE_COOKIE}=(\\w+)`))?.[1], navigator.languages.join(","))

/** Only when the root layout itself breaks, so it has to bring its own page. */
export default function GlobalError(props: { error: Error & { digest?: string } }) {
  const language = useSyncExternalStore(never, browserLanguage, () => "sv" as const)
  return (
    <html lang={language}>
      <body className="font-sans antialiased"><CopyProvider language={language}><ErrorPage {...props} /></CopyProvider></body>
    </html>
  )
}
