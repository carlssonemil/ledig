"use client"

import "./globals.css"
import ErrorPage from "./error"

/** Only when the root layout itself breaks, so it has to bring its own page. */
export default function GlobalError(props: { error: Error & { digest?: string } }) {
  return (
    <html lang="sv">
      <body className="font-sans antialiased"><ErrorPage {...props} /></body>
    </html>
  )
}
