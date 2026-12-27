import type { MonthRange, PoolType } from "@/lib/day-map"
import type { Language } from "./language"

/** Every Swedish text in the app. `en.ts` has the same ones, and TypeScript stops the build if it lacks any. */

const MONTHS = ["Januari", "Februari", "Mars", "April", "Maj", "Juni", "Juli", "Augusti", "September", "Oktober", "November", "December"]
const MONTHS_SHORT = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"]
/** Index = JS `Date#getDay()`. */
const WEEKDAYS = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"]
const WEEKDAYS_SHORT = ["sön", "mån", "tis", "ons", "tor", "fre", "lör"]

/** The kinds of vacation day: for one day, for several, and as a heading. */
const KINDS: Record<PoolType, { one: string; many: string; title: string }> = {
  normal: { one: "vanlig", many: "vanliga", title: "Vanliga" },
  stored: { one: "sparad", many: "sparade", title: "Sparade" },
  extra: { one: "extra", many: "extra", title: "Extra" },
}

const parts = (key: string) => key.split("-").map(Number)
const month = (index: number) => MONTHS[index].toLowerCase()

/** "4,5" for 4.5. */
const number = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",")
const dayWord = (n: number): string => (n === 1 ? "dag" : "dagar")
/** "3 dagar", "1 dag", "4,5 dagar" */
const days = (n: number) => `${number(n)} ${dayWord(n)}`
/** "2 vanliga", "1 sparad" */
const ofKind = (kind: PoolType, n: number) => `${number(n)} ${KINDS[kind][n === 1 ? "one" : "many"]}`
/** "4 semesterdagar" */
const vacationDays = (n: number) => `${n} ${n === 1 ? "semesterdag" : "semesterdagar"}`
/** "a", "a och b", "a, b och c" */
const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} och ${items.at(-1)}`)

/** "25 juni" */
const longDate = (key: string) => `${parts(key)[2]} ${month(parts(key)[1] - 1)}`
/** "25 jun" */
const shortDate = (key: string) => `${parts(key)[2]} ${MONTHS_SHORT[parts(key)[1] - 1]}`
/** "21 jun", "21–24 jun", "28 jun–2 jul" */
function dateSpan(start: string, end: string): string {
  if (start === end) return shortDate(start)
  return start.slice(0, 7) === end.slice(0, 7) ? `${parts(start)[2]}–${shortDate(end)}` : `${shortDate(start)}–${shortDate(end)}`
}

const countWord = (n: number) => ({ 2: "två", 3: "tre" })[n] ?? String(n)
const planned = (n: number) => (n === 1 ? "planerad" : "planerade")
const CONNECTION = "Något gick fel. Kontrollera anslutningen och försök igen."

export const sv = {
  language: "sv" as Language,

  cancel: "Avbryt",
  save: "Spara",
  done: "Klar",
  tryAgain: "Försök igen",
  getStarted: "Kom igång",
  toStart: "Till startsidan",
  vacationDaysTitle: "Semesterdagar",
  days: "Dagar",
  expires: "Går ut (valfritt)",

  number,
  dayWord,
  countDays: days,
  ofKind,
  vacationDays,
  list,
  kinds: KINDS,
  /** A vacation without a name. */
  unnamed: "Ledigt",

  months: MONTHS,
  /** As written inside a sentence. */
  month,
  weekdays: WEEKDAYS,
  weekdaysShort: WEEKDAYS_SHORT,
  longDate,
  shortDate,
  /** "31 dec 2027" */
  shortDateYear: (key: string) => `${shortDate(key)} ${key.slice(0, 4)}`,
  dateSpan,
  /** "januari–november", or "januari" for a single month. */
  monthSpan: (months: MonthRange[]) => [...new Set([months[0], months[months.length - 1]])].map((m) => month(m.month)).join("–"),

  /** Holidays go by their Swedish names in the code and the database. These three say what to show. */
  holiday: (name: string) => name,
  /** What a suggestion is named after. */
  occasion: (name: string) => name,
  /** The vacations in the example year. */
  example: (name: string) => name,

  site: {
    description: "Full koll på dina semesterdagar. Se hur många du har kvar, vad du har planerat och när röda dagar ger dig längre ledigt.",
    signIn: "Logga in",
    yourYear: "Ditt år",
    headline: "Full koll på dina semesterdagar.",
    intro: "Se hur många du har kvar, vilka du har planerat och vad du har använt dem till. Du får också förslag på när röda dagar ger dig längre ledigt.",
    goOn: "Fortsätt planera",
    toYourYear: "Till ditt eget år",
    planYourYear: "Planera ditt eget år",
    privacy: "Integritet",
    terms: "Villkor",
  },
  tryOut: {
    help: "Prova själv: tryck på dagarna du vill vara ledig. Inget sparas.",
    noneLeft: "Tryck på en planerad dag för att ta bort den, eller börja om.",
    reset: "Börja om",
    title: "Ett exempel",
    empty: "Inget är planerat. Tryck på en dag i kalendern.",
  },
  signIn: {
    title: "Logga in",
    question: "Hur många dagar har du kvar?",
    intro: "Inget konto än? Det skapas när du loggar in.",
    failed: "Det gick inte att logga in. Försök igen.",
    noGoogle: "Det gick inte att nå Google. Kontrollera anslutningen och försök igen.",
    google: "Fortsätt med Google",
    /** Around the links to the terms and the privacy page. */
    legal: ["När du fortsätter godkänner du ", "villkoren", ". Så här hanterar Ledig dina ", "personuppgifter", "."],
  },
  goodbye: {
    pageTitle: "Kontot är borttaget",
    question: "Hej då!",
    title: "Ditt konto är borttaget",
    intro: "Allt du har planerat är också borta. Du är välkommen tillbaka när du vill.",
    again: "Skapa ett nytt konto",
  },
  problem: {
    word: "OJ!" as "OJ!" | "OH!",
    title: "Sidan kunde inte visas.",
    text: "Det du har sparat finns kvar. Kontrollera anslutningen och försök igen.",
    missingPage: "Sidan finns inte",
    missingTitle: "Sidan finns inte.",
    missingText: "Den kan ha flyttats, eller så är adressen fel.",
  },

  menu: {
    account: "Konto",
    appearance: "Utseende",
    light: "Ljust",
    dark: "Mörkt",
    auto: "Auto",
    language: "Språk",
    languageFailed: "Det gick inte att byta språk. Försök igen.",
    settings: "Inställningar",
    report: "Rapportera ett problem",
    signOut: "Logga ut",
    signOutFailed: "Det gick inte att logga ut. Försök igen.",
  },
  account: {
    yourData: "Dina uppgifter",
    spreadsheet: "En rad per dag, till Excel eller Numbers.",
    fullCopy: "Fullständig kopia",
    fullCopyHelp: "Allt du har sparat, som JSON.",
    download: "Ladda ner",
    logins: "Inloggningar",
    otherDevices: "Andra enheter",
    othersOut: "De är utloggade.",
    othersHelp: "Om du har glömt att logga ut någonstans.",
    deleteTitle: "Ta bort konto",
    deleteAll: "Ta bort allt",
    deleteHelp: "Kontot och allt du har planerat försvinner direkt.",
    deleteAsk: "Ta bort…",
    deleteQuestion: "Vill du ta bort kontot och allt du har planerat? Det går inte att ångra.",
    deleteYes: "Ta bort kontot",
    deleteNo: "Behåll kontot",
    /** Links to the privacy page and the terms, with a word between. */
    legal: ["Integritet", " och ", "villkor"],
  },
  report: {
    sent: "Tack! Rapporten är skickad.",
    send: "Skicka",
    question: "Vad gjorde du, och vad hände?",
    help: "Det du skriver publiceras öppet på GitHub, så ta inte med något privat. Ditt namn och din e-postadress följer inte med.",
  },

  /** The yellow banner and the lines about days left. */
  year: {
    daysLeft(left: number): string {
      if (left < 0) return `Du har planerat ${days(-left)} för mycket.`
      return left === 0 ? "Du har inga dagar kvar." : `Du har ${days(left)} kvar.`
    },
    /** Normal days that can't be used after the vacation year ends. */
    ending(atRisk: number, left: number, endKey: string): string {
      const which = atRisk < left ? `${number(atRisk)} av dem` : atRisk === 1 ? "Den" : "De"
      return `${which} gäller till ${longDate(endKey)}.`
    },
    /** A year in a sentence. One that reaches into the next calendar year needs an explanation. */
    named: (year: string) => (year.includes("/") ? `semesteråret ${year}` : year),
    nothingUsed: (year: string) => `Ingen semester är inlagd ${year}.`,
    /** How a vacation year that is over turned out. */
    past(left: number, year: string): string {
      if (left < 0) return `Du planerade ${days(-left)} för mycket ${year}.`
      return left === 0 ? `Du använde alla dina vanliga dagar ${year}.` : `${ofKind("normal", left)} ${dayWord(left)} blev över ${year}.`
    },
    nothingNext: "Ingen ledighet är planerad.",
    ongoing: (name: string | null, endKey: string) => `${name ?? "Ledigt"} pågår till ${longDate(endKey)}.`,
    upcoming: (name: string | null, daysTo: number) => `${name ?? "Ledigt"} börjar om ${days(daysTo)}.`,
    /** Leftover days in the year they come from. */
    saving: (n: number, from: string, to: string) => (n === 0 ? `Inga dagar från ${from} sparas.` : `${days(n)} från ${from} sparas till ${to}.`),
    /** The same days once the year is over, or in the next one. */
    saved: (n: number, from: string) => `${days(n)} från ${from} är ${n === 1 ? "sparad" : "sparade"}.`,
    savedQuestion: (from: string) => `Har du redan lagt in dagarna från ${from}?`,
    yes: "Ja",
    noSave: (n: number) => `Nej, spara ${n}`,
    change: "Ändra",
    changeSaved: (from: string) => `Ändra dagar från ${from}`,
    expiry: (kind: PoolType, left: number, date: string) => `${ofKind(kind, left)} ${dayWord(left)} går ut ${shortDate(date)} ${date.slice(0, 4)}.`,

    plan: "Planera semester",
    saveDays: "Spara dagar",
    list: "Din ledighet",
    empty: "Tryck på en dag i kalendern för att planera din första ledighet.",
    noHolidays: (years: number[]) => `Kunde inte hämta röda dagar för ${years.join(", ")}. Vissa dagar kan visas fel tills det fungerar igen.`,
  },
  toast: {
    undo: "Ångra",
    undone: "Ändringen är ångrad.",
    planned: (name: string | null) => `${name ?? "Ledigheten"} är planerad.`,
    removed: (name: string | null) => `${name ?? "Ledigheten"} är borttagen.`,
    split: (name: string | null, count: number) => `${name ?? "Ledigheten"} är delad i ${countWord(count)}.`,
    changed: "Ändringarna är sparade.",
    settings: "Inställningarna är sparade.",
  },
  calendar: {
    label: "Kalender",
    show: "Visa",
    hide: "Dölj",
    accrualYear: "Semesterår",
    calendarYear: "Kalenderår",
    previousYear: "Föregående år",
    nextYear: "Nästa år",
    previousMonth: "Föregående månad",
    nextMonth: "Nästa månad",
    fromTo: (from: string, to: string) => `${from} till ${to}`,
    normalDays: (start: string, end: string) =>
      `Vanliga dagar gäller semesteråret ${longDate(start)} ${start.slice(0, 4)} till ${longDate(end)} ${end.slice(0, 4)}.`,
    legend: "Färgerna i kalendern",
    /** "2" + "sparade kvar": the number is set in bold. */
    left: (kind: PoolType, n: number) => ({ count: number(n), words: `${KINDS[kind][n === 1 ? "one" : "many"]} kvar` }),
    redDay: "Röd dag",
    redDayOrEve: "Röd dag eller afton",
    halfDayTitle: "Halvdag",
  },
  /** What there is to say about a day. */
  day: {
    workday: "arbetsdag",
    halfDay: "halvdag",
    vacation: (kind: PoolType) => `${KINDS[kind].one} semesterdag`,
    today: "idag",
  },
  /** The one change of day type offered in the planning dialog, and what is said afterwards. */
  marks: {
    work: { label: "Gör till arbetsdag", done: (date: string) => `${longDate(date)} är en arbetsdag.` },
    notHalf: { label: "Inte halvdag", done: (date: string) => `${longDate(date)} är inte längre en halvdag.` },
    free: { label: "Gör till ledig dag", done: (date: string) => `${longDate(date)} är en ledig dag.` },
    half: { label: "Gör till halvdag", done: (date: string) => `${longDate(date)} är en halvdag.` },
  },

  plan: {
    when: "När vill du vara ledig?",
    pressDays: "Tryck på första och sista dagen.",
    tooFew: (needed: number, payable: number) => `${vacationDays(needed)} behövs, men du har ${payable || "inga kvar"}.`,
    /** `unused` are kinds that have days left but were left out. */
    shorter: (unused: PoolType[]) => `Välj en kortare period${unused.length ? ` eller ta med ${list(unused.map((k) => KINDS[k].many))} dagar` : ""}.`,
    free: "Kostar ingen semester.",
    alreadyPlanned: "De här dagarna är redan planerade.",
    alreadyOff: "Du är redan ledig då.",
    gives: (needed: number, daysOff: number) => `${vacationDays(needed)} ger ${days(daysOff)} ledigt.`,
    /** After the dates. */
    ofWhichPlanned: (n: number) => `, ${n} redan ${planned(n)}.`,
    pressLast: ". Tryck på sista dagen om du vill ha fler.",
    goesFirst: (kind: PoolType) => `${KINDS[kind].title} dagar används först. Tryck på en typ för att hoppa över den.`,
    expiringFirst: "Sparade dagar som går ut används först. Tryck på en typ för att hoppa över den.",
    whichDays: "Vilka dagar som får användas",
    usableFrom: (date: string) => `från ${shortDate(date)}`,
    noneLeft: "inga kvar",
    notUsed: "används inte",
    takes: (n: number) => `tar ${n}`,
    takesOf: (n: number, left: number) => `tar ${n} av ${left}`,
    left: (n: number) => `${number(n)} kvar`,
    name: "Namn (valfritt)",
    nameExample: "Till exempel Midsommar",
    submit: "Planera",
    submitDays: (n: number) => `Planera ${days(n)}`,
    suggestions: "Förslag på ledighet",
    pressSuggestion: "Tryck på ett förslag för att fylla i dagarna.",
    otherSuggestions: "Andra förslag",
    showCalendar: "Visa kalendern",
    showSuggestions: "Visa förslag",
    howLong: "Hur länge",
    lengths: { weekend: "Långhelg", week: "En vecka", fortnight: "Två veckor" },
    daysOff: (n: number) => `${days(n)} ledigt`,
  },
  edit: {
    title: (name: string | null) => `Ändra ${name ?? "ledighet"}`,
    name: "Namn",
    from: "Från",
    to: "Till",
    startEarlier: "Börja en dag tidigare",
    startLater: "Börja en dag senare",
    endEarlier: "Sluta en dag tidigare",
    endLater: "Sluta en dag senare",
    removed: "borttagen",
    putBack: "lägg tillbaka",
    /** What pressing a day does: read out with the day, and as a sentence below the days. */
    press: {
      kindOrRemove: { hint: "byta typ eller ta bort", text: "Tryck på en dag för att byta typ eller ta bort den." },
      remove: { hint: "ta bort", text: "Tryck på en dag för att ta bort den." },
      kind: { hint: "byta typ", text: "Tryck på en dag för att byta typ." },
    },
    /** What a removed day in the middle leads to. */
    split: (count: number, spans: string[]) => `Blir ${countWord(count)} ledigheter${spans.length ? `: ${list(spans)}` : ""}.`,
    allDays: "Byt alla dagar",
    removeAll: "Ta bort allt",
  },
  saveDays: {
    title: (year: string) => `Spara dagar till ${year}`,
    room: (n: number, year: string) => `Du har ${ofKind("normal", n)} ${dayWord(n)} kvar ${year}.`,
    none: "Spara inga dagar",
    submit: (n: number) => `Spara ${days(n)}`,
    alreadyPlanned: (n: number) => `Du har redan planerat ${n} av dem.`,
    law: "Enligt semesterlagen får du spara dagar utöver 20 per år, i upp till fem år. Ditt avtal kan säga något annat.",
    turnOff: "Du kan stänga av automatiskt sparande i inställningarna.",
  },

  settings: {
    title: "Inställningar",
    discard: "Vill du slänga ändringarna?",
    discardYes: "Släng",
    discardNo: "Fortsätt ändra",
    workdays: "Arbetsdagar",
    batches: "Sparade och extra dagar",
    noWorkdays: "Välj minst en dag.",

    perYear: "Semesterdagar per år",
    inYear: (year: string) => `Semesterdagar ${year}`,
    onwards: (year: string) => `${year} och framåt`,
    otherThisYear: "Annat antal i år",
    lowest: (n: number, savedToo: boolean) => `Du har redan planerat ${savedToo ? "eller sparat " : ""}${n} av dem.`,
    yearStarts: "Semesteråret börjar",
    yearStartsHelp: "Då får du nya dagar.",
    day: "Dag",
    month: "Månad",

    autoSave: "Spara dagar automatiskt",
    autoSaveHelp: "Vanliga dagar som blir över följer med till nästa år.",
    limit: "Högst per år",
    limitHelp: "Semesterlagen tillåter dagar utöver 20. Ditt avtal kan säga något annat.",
    /** The name of days saved from a year. In the database it's always the Swedish one: see `shownLabel`. */
    fromYear: (year: string) => `Från ${year}`,
    savedAutomatically: "sparas automatiskt",
    expiresOn: (date: string) => `går ut ${shortDate(date)} ${date.slice(0, 4)}`,
    neverExpires: "går aldrig ut",
    changeBatch: (name: string) => `Ändra ${name}`,
    kind: "Typ",
    name: "Namn",
    storedExample: "Till exempel Från 2026",
    extraExample: "Till exempel Övertid",
    remove: "Ta bort",
    done: "Klart",
    add: "Lägg till dagar",
    plannedFrom: (n: number) => `Du har redan planerat ${days(n)} från den här.`,

    halfDays: "Halvdagar",
    halfDaysHelp: "Tar du semester en halvdag kostar det en hel dag. Andra halvdagar markerar du i kalendern.",
    halfDayRules: {
      none: { label: "Inga halvdagar", help: null as string | null },
      before_all: { label: "Före varje röd dag", help: "Till exempel Kristi himmelsfärdsdag." as string | null },
      before_select: { label: "Bara vissa dagar", help: "Före påsk, midsommar, jul och nyår, och valborg på en fredag." as string | null },
    },
    eves: "Aftnar",
    evesOff: "Lediga utan semester",
    evesHelp: "Midsommarafton, julafton och nyårsafton. Jobbar du någon av dem, eller en annan ledig dag? Tryck på den i kalendern.",
    fewer: (label: string) => `${label}, färre`,
    more: (label: string) => `${label}, fler`,
  },
  setup: {
    emptyTitle: "Tre frågor, sedan är året klart.",
    emptyText: "Hur många dagar du får, vilka dagar du jobbar och om du har sparade dagar.",
    step: (step: number, of: number) => `Steg ${step} av ${of}`,
    /** The headings follow what the user picks. */
    yearSentence: (thisYear: number, later: number) =>
      thisYear === later ? `Du får ${days(later)} om året.` : `Du får ${days(thisYear)} i år och sedan ${later} om året.`,
    whichDays: "Vilka dagar jobbar du?",
    /** `inARow` is set for three days or more without a gap. */
    workSentence: (names: string[], inARow: boolean) => `Du jobbar ${inARow ? `${names[0]} till ${names.at(-1)}` : list(names)}.`,
    totalSentence: (total: number) => `Du har ${days(total)} att ta ut.`,
    more: (n: number) => `och ${n} till`,
    yourYear: "Ditt semesterår",
    yourYearHelp: "Står oftast i ditt anställningsavtal.",
    workHelp: "Andra dagar kostar ingen semester.",
    moreDays: "Har du fler dagar?",
    moreDaysHelp: "Sparade från tidigare år, eller extra från din arbetsgivare. Du kan lägga till dem senare också.",
    back: "Tillbaka",
    next: "Fortsätt",
    finish: "Visa mitt år",
  },

  csv: ["Datum", "Typ", "Ledighet", "Sparade eller extra dagar"],

  /** What a value that was sent is called in an error. */
  fields: {
    date: "Datumet", row: "Raden", year: "Året", type: "Typen", day: "Dagen", choice: "Valet", month: "Månaden",
    firstDay: "Första dagen", lastDay: "Sista dagen", count: "Antal dagar", annualDays: "Antal semesterdagar",
    halfDayRule: "Halvdagsregeln", eves: "Inställningen för aftnar", autoSave: "Inställningen för sparade dagar", limit: "Högst per år",
  },
  errors: {
    connection: CONNECTION,
    later: "Något gick fel. Försök igen om en stund.",
    notSetUp: "Slutför uppsättningen av din semester först.",
    signedOut: "Du är utloggad. Logga in igen.",
    loadYear: "Kunde inte hämta det året. Försök igen.",
    stale: "Sparat, men året kunde inte uppdateras. Ladda om sidan.",
    load: "Kunde inte hämta uppgifterna. Försök igen.",
    noHolidays: "Kunde inte hämta röda dagar just nu. Försök igen om en stund.",

    invalid: (field: string) => `${field} är ogiltigt.`,
    wholeNumber: (field: string, min: number, max: number) => `${field} måste vara ett heltal mellan ${min} och ${max}.`,
    halfNumber: (field: string, min: number, max: number) => `${field} måste vara hela eller halva dagar mellan ${min} och ${max}.`,
    name: "Namnet är ogiltigt.",
    longName: (max: number) => `Namnet får vara högst ${max} tecken.`,
    vacation: "Ledigheten är ogiltig.",
    settings: "Ogiltiga inställningar.",
    batches: "Ogiltiga sparade eller extra dagar.",
    workdays: "Välj minst en arbetsdag.",

    order: "Första dagen måste vara före den sista.",
    longVacation: (max: number) => `Ledigheten får vara högst ${max} dagar.`,
    noKinds: "Välj minst en typ av dagar.",
    enoughFor: (paid: number, wanted: number) => `Dagarna räcker till ${paid} av ${wanted}. Välj en kortare period.`,
    changed: "Ledigheten har ändrats sedan du öppnade den. Stäng och öppna den igen.",
    short: "Dagarna räcker inte.",
    hasVacation: "Du har semester den dagen. Ändra semestern i stället.",

    notStarted: "Det året har inte börjat än.",
    onlyLeft: (n: number, year: string) => `Du har bara ${days(n)} kvar ${year}.`,
    usableFrom: (date: string) => `Dagarna kan användas från ${longDate(date)} ${date.slice(0, 4)}. Välj ett senare datum.`,

    saveSettings: "Något gick fel när inställningarna skulle sparas. Försök igen.",
    noSettings: "Inställningarna hittades inte.",
    saveSetup: "Det gick inte att spara dina inställningar. Försök igen.",
    saveSetupOffline: "Det gick inte att spara. Kontrollera anslutningen och försök igen.",
    manyBatches: (max: number) => `Du kan ha högst ${max} omgångar sparade och extra dagar.`,
    noBatch: "Dagarna hittades inte. Ladda om sidan.",
    wholeDays: "Ange hela dagar.",
    batchInUse: (name: string, n: number, vacations: string[]) => `${name} kan inte tas bort. ${days(n)} är ${planned(n)} i ${list(vacations)}.`,

    export: "Det gick inte att hämta dina uppgifter. Försök igen.",
    signOutOthers: "Det gick inte att logga ut de andra enheterna. Försök igen.",
    deleteAccount: "Det gick inte att ta bort kontot. Försök igen.",
    emptyReport: "Skriv vad som hände.",
    longReport: (max: number) => `Texten får vara högst ${max} tecken.`,
    manyReports: "Du har redan skickat flera i dag. Försök igen i morgon.",
    report: "Det gick inte att skicka. Försök igen om en stund.",
  },
}

export type Copy = typeof sv
/** One of the texts, for code that doesn't know the language. */
export type Message = (copy: Copy) => string
export type MarkKey = keyof Copy["marks"]
