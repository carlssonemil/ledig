import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { themeInitScript } from "@/lib/theme"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", axes: ["opsz"], display: "swap" })

const DESCRIPTION = "Se hela årets ledighet på en gång. Röda dagar, halvdagar och din semester i samma kalender."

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
