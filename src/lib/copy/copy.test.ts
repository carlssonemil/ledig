import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { exampleYear } from "@/lib/example-year"
import { en } from "./en"
import { pickLanguage } from "./language"
import { sv } from "./sv"

describe("pickLanguage", () => {
  it.each<[string, string | undefined, string | null, "sv" | "en"]>([
    ["Swedish browser", undefined, "sv", "sv"],
    ["English browser with Swedish further down", undefined, "en-US,en;q=0.9,sv;q=0.8", "sv"],
    ["Swedish in Finland", undefined, "fi,sv-FI;q=0.5", "sv"],
    ["English browser", undefined, "en-GB,en;q=0.9", "en"],
    ["another language", undefined, "de-DE,de;q=0.9", "en"],
    ["Swedish refused", undefined, "en,sv;q=0", "en"],
    ["nothing sent", undefined, null, "sv"],
    ["anything goes", undefined, "*", "sv"],
    ["empty", undefined, "", "sv"],
    ["a choice wins", "en", "sv", "en"],
    ["also the other way", "sv", "en", "sv"],
    ["a cookie that isn't a language", "xx", "en", "en"],
  ])("%s", (_, chosen, sent, language) => expect(pickLanguage(chosen, sent)).toBe(language))
})

describe("English", () => {
  it("counts", () => {
    expect([1, 0, 2, 4.5].map(en.countDays)).toEqual(["1 day", "0 days", "2 days", "4.5 days"])
    expect(en.year.daysLeft(1)).toBe("You have 1 day left.")
    expect(en.year.daysLeft(-3)).toBe("You have planned 3 days too many.")
    expect([en.year.saved(1, "2026"), en.year.saved(5, "2026")]).toEqual(["1 day from 2026 is saved.", "5 days from 2026 are saved."])
    expect([en.year.ending(1, 12, "2026-12-31"), en.year.ending(7, 7, "2026-12-31")]).toEqual(["1 of them is valid until 31 December.", "They are valid until 31 December."])
    expect([en.plan.gives(1, 4), en.plan.gives(4, 9)]).toEqual(["1 vacation day gives 4 days off.", "4 vacation days give 9 days off."])
  })
  it("writes dates and lists", () => {
    expect(en.dateSpan("2027-06-28", "2027-07-02")).toBe("28 Jun–2 Jul")
    expect(en.dateSpan("2027-06-21", "2027-06-24")).toBe("21–24 Jun")
    expect(en.shortDateYear("2027-12-31")).toBe("31 Dec 2027")
    expect([en.list(["a"]), en.list(["a", "b", "c"])]).toEqual(["a", "a, b and c"])
  })
  it("has a name for every holiday, and leaves a new one as it is", () => {
    const names = Object.values(exampleYear().dayMap).flatMap((d) => d.holidayName ?? [])
    expect(names.length).toBeGreaterThan(10)
    for (const name of names) expect(en.holiday(name), name).toMatch(new RegExp(`^.+ \\(${name}\\)$`))
    expect(en.holiday("Ny helgdag")).toBe("Ny helgdag")
    expect(en.occasion("Jul och nyår")).toBe("Christmas and New Year")
  })
})

/** Every text, with functions left out: TypeScript can't see that one was copied but never translated. */
function texts(value: unknown, at = ""): Array<[string, string]> {
  if (typeof value === "string") return [[at, value]]
  return value && typeof value === "object" ? Object.entries(value).flatMap(([k, v]) => texts(v, `${at}.${k}`)) : []
}

describe("the two languages", () => {
  it("nothing Swedish is left in the English texts", () => {
    // Swedish words that help someone who meets them at work.
    const meant = [".language", ".settings.halfDayRules.before_select.help"]
    expect(texts(en).filter(([at, text]) => /[åäö]/i.test(text) && !meant.includes(at))).toEqual([])
    const swedish = new Map(texts(sv))
    const same = texts(en).filter(([at, text]) => swedish.get(at) === text && text.length > 4).map(([, text]) => text)
    expect(new Set(same)).toEqual(new Set(["April", "Extra", "September", "November", "December", "extra"]))
  })
  it("no Swedish text outside the text files", () => {
    const src = path.resolve(import.meta.dirname, "../..")
    // Data with Swedish names, the reports the owner reads, and the picture shown with a shared link.
    const allowed = /(^|\/)(sv\.tsx?|holidays\.ts|suggestions\.ts|example-year\.ts|saved-days\.ts|user-reports\.ts|opengraph-image\.tsx|[^/]*\.test\.tsx?)$/
    const found = (readdirSync(src, { recursive: true }) as string[])
      .filter((file) => /\.tsx?$/.test(file) && !allowed.test(file))
      .filter((file) => {
        const code = readFileSync(path.join(src, file), "utf8").replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "")
        return /[åäöÅÄÖ]/.test(code) || /\b(?:aria-label|label|title|placeholder|help|intro|question|text|detail)="[A-Za-z]/.test(code)
      })
    // The English legal pages have their headings in the code, like the Swedish ones.
    expect(found.filter((file) => !/\(public\)\/\w+\/en\.tsx$/.test(file))).toEqual([])
  })
})
