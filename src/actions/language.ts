"use server"

import { cookies } from "next/headers"
import { isLanguage, LANGUAGE_COOKIE, type Language } from "@/lib/copy/language"

const DAY = 60 * 60 * 24

/**
 * Remembers the language in this browser. Next.js then sends the page back in it. Set here and not by a script, because
 * Safari forgets those cookies after a week.
 */
export async function setLanguageAction(language: Language): Promise<void> {
  if (!isLanguage(language)) return
  ;(await cookies()).set(LANGUAGE_COOKIE, language, {
    maxAge: 400 * DAY, // the longest that browsers allow
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
}
