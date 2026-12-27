import { cookies, headers } from "next/headers"
import type { Metadata } from "next"
import { cache } from "react"
import { copyFor, LANGUAGE_COOKIE, pickLanguage, type Language } from "./language"
import type { Copy, Message } from "./sv"

/** The visitor's language, for pages and actions. */
export const getLanguage = cache(async (): Promise<Language> => {
  const [chosen, sent] = await Promise.all([cookies(), headers()])
  return pickLanguage(chosen.get(LANGUAGE_COOKIE)?.value, sent.get("accept-language"))
})

export const getCopy = async (): Promise<Copy> => copyFor(await getLanguage())

/** `generateMetadata` for a page with only a title. */
export const pageTitle = (title: Message, rest?: Metadata) => async (): Promise<Metadata> => ({ ...rest, title: title(await getCopy()) })
