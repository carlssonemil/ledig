import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { themeInitScript } from "@/lib/theme"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", axes: ["opsz"], display: "swap" })

const DESCRIPTION = "Full koll på dina semesterdagar. Se hur många du har kvar, vad du har planerat och när röda dagar ger dig längre ledigt."

export const metadata: Metadata = {
  metadataBase: new URL("https://ledig.emca.app"),
  title: { default: "Ledig", template: "%s | Ledig" },
  description: DESCRIPTION,
  openGraph: { title: "Ledig", description: DESCRIPTION, siteName: "Ledig", locale: "sv_SE", type: "website" },
  twitter: { card: "summary_large_image" },
}

// The dialogs sit at the bottom of a phone screen: let the keyboard push them up instead of covering them.
export const viewport: Viewport = { interactiveWidget: "resizes-content" }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="sv" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>{children}</body>
    </html>
  )
}
