import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { CopyProvider } from "@/lib/copy/provider"
import { getCopy, getLanguage } from "@/lib/copy/server"
import { sv } from "@/lib/copy/sv"
import { themeInitScript } from "@/lib/theme"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", axes: ["opsz"], display: "swap" })

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL("https://ledig.emca.app"),
    title: { default: "Ledig", template: "%s | Ledig" },
    description: (await getCopy()).site.description,
    // A shared link looks the same to everyone, so it's always in Swedish, like its picture.
    openGraph: { title: "Ledig", description: sv.site.description, siteName: "Ledig", locale: "sv_SE", type: "website" },
    twitter: { card: "summary_large_image" },
  }
}

// The dialogs sit at the bottom of a phone screen: let the keyboard push them up instead of covering them.
export const viewport: Viewport = { interactiveWidget: "resizes-content" }

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const language = await getLanguage()
  return (
    <html lang={language} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}><CopyProvider language={language}>{children}</CopyProvider></body>
    </html>
  )
}
