import { en } from "./en"
import { sv, type Copy } from "./sv"

export type Language = "sv" | "en"

/** Each in its own words, so that it can be found by someone who can't read the other. */
export const LANGUAGES: ReadonlyArray<{ value: Language; label: string }> = [
  { value: "sv", label: "Svenska" },
  { value: "en", label: "English" },
]

export const LANGUAGE_COOKIE = "ledig-language"

export const isLanguage = (value: unknown): value is Language => value === "sv" || value === "en"

export const copyFor = (language: Language): Copy => (language === "en" ? en : sv)

/**
 * The user's own choice, and otherwise what the browser asks for: Swedish if it's anywhere in the list, since many
 * Swedes have a browser in English. Without a list it's Swedish, as for most search engines.
 */
export function pickLanguage(chosen: string | undefined, acceptLanguage: string | null): Language {
  if (isLanguage(chosen)) return chosen
  const wanted = (acceptLanguage ?? "").split(",").flatMap((item) => {
    const [tag, ...params] = item.split(";").map((s) => s.trim().toLowerCase())
    const refused = params.some((p) => /^q\s*=\s*0(\.0*)?$/.test(p))
    return tag && tag !== "*" && !refused ? [tag.split("-")[0]] : []
  })
  return wanted.length === 0 || wanted.includes("sv") ? "sv" : "en"
}
