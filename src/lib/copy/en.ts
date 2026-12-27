import type { MonthRange, PoolType } from "@/lib/day-map"
import { EXAMPLES, HOLIDAYS, OCCASIONS } from "./holidays"
import type { Copy } from "./sv"

/** Every English text in the app. The comments are in `sv.ts`. */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

const KINDS: Copy["kinds"] = {
  normal: { one: "regular", many: "regular", title: "Regular" },
  stored: { one: "saved", many: "saved", title: "Saved" },
  extra: { one: "extra", many: "extra", title: "Extra" },
}

const parts = (key: string) => key.split("-").map(Number)
const month = (index: number) => MONTHS[index]

const number = (n: number) => String(Math.round(n * 10) / 10)
const dayWord = (n: number) => (n === 1 ? "day" : "days")
const days = (n: number) => `${number(n)} ${dayWord(n)}`
const ofKind = (kind: PoolType, n: number) => `${number(n)} ${KINDS[kind][n === 1 ? "one" : "many"]}`
const vacationDays = (n: number) => `${n} vacation ${dayWord(n)}`
const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`)

const longDate = (key: string) => `${parts(key)[2]} ${month(parts(key)[1] - 1)}`
const shortDate = (key: string) => `${parts(key)[2]} ${MONTHS_SHORT[parts(key)[1] - 1]}`
function dateSpan(start: string, end: string): string {
  if (start === end) return shortDate(start)
  return start.slice(0, 7) === end.slice(0, 7) ? `${parts(start)[2]}–${shortDate(end)}` : `${shortDate(start)}–${shortDate(end)}`
}

const countWord = (n: number) => ({ 2: "two", 3: "three" })[n] ?? String(n)
const isAre = (n: number) => (n === 1 ? "is" : "are")
const holiday = (name: string) => HOLIDAYS[name] ?? name

export const en: Copy = {
  language: "en",

  cancel: "Cancel",
  save: "Save",
  done: "Done",
  tryAgain: "Try again",
  getStarted: "Get started",
  toStart: "Home",
  vacationDaysTitle: "Vacation days",
  days: "Days",
  expires: "Expires (optional)",

  number,
  dayWord,
  countDays: days,
  ofKind,
  vacationDays,
  list,
  kinds: KINDS,
  unnamed: "Time off",

  months: MONTHS,
  month,
  weekdays: WEEKDAYS,
  weekdaysShort: WEEKDAYS_SHORT,
  longDate,
  shortDate,
  shortDateYear: (key) => `${shortDate(key)} ${key.slice(0, 4)}`,
  dateSpan,
  monthSpan: (months: MonthRange[]) => [...new Set([months[0], months[months.length - 1]])].map((m) => month(m.month)).join("–"),

  // The Swedish name too: it's the one colleagues and time reports use.
  holiday: (name) => (name in HOLIDAYS ? `${HOLIDAYS[name]} (${name})` : name),
  occasion: (name) => OCCASIONS[name] ?? holiday(name),
  example: (name) => EXAMPLES[name] ?? name,

  site: {
    description: "Stay on top of your vacation days. See how many you have left, what you have planned and when public holidays give you more time off.",
    signIn: "Log in",
    yourYear: "Your year",
    headline: "Stay on top of your vacation days.",
    // As many lines as in Swedish, so that nothing moves when the language is changed
    intro: "See how many you have left, which are planned and what you used them for. You also get tips on when public holidays give you more time off.",
    goOn: "Keep planning",
    toYourYear: "To your own year",
    planYourYear: "Plan your own year",
    privacy: "Privacy",
    terms: "Terms",
  },
  tryOut: {
    help: "Try it: press the days you want off. Nothing is saved.",
    noneLeft: "Press a planned day to remove it, or start over.",
    reset: "Start over",
    title: "An example",
    empty: "Nothing is planned. Press a day in the calendar.",
  },
  signIn: {
    title: "Log in",
    question: "How many days do you have left?",
    intro: "No account yet? It's created when you log in.",
    failed: "Couldn't log you in. Try again.",
    noGoogle: "Couldn't reach Google. Check your connection and try again.",
    google: "Continue with Google",
    legal: ["By continuing you accept the ", "terms", ". This is how Ledig handles your ", "personal data", "."],
  },
  goodbye: {
    pageTitle: "Account deleted",
    question: "Goodbye!",
    title: "Your account is deleted",
    intro: "Everything you planned is gone too. You're welcome back whenever you like.",
    again: "Create a new account",
  },
  problem: {
    word: "OH!",
    title: "The page couldn't be shown.",
    text: "What you have saved is still there. Check your connection and try again.",
    missingPage: "Page not found",
    missingTitle: "This page doesn't exist.",
    missingText: "It may have moved, or the address is wrong.",
  },

  menu: {
    account: "Account",
    appearance: "Appearance",
    light: "Light",
    dark: "Dark",
    auto: "Auto",
    language: "Language",
    languageFailed: "Couldn't change the language. Try again.",
    settings: "Settings",
    report: "Report a problem",
    signOut: "Log out",
    signOutFailed: "Couldn't log you out. Try again.",
  },
  account: {
    yourData: "Your data",
    spreadsheet: "One row per day, for Excel or Numbers.",
    fullCopy: "Full copy",
    fullCopyHelp: "Everything you have saved, as JSON.",
    download: "Download",
    logins: "Logins",
    otherDevices: "Other devices",
    othersOut: "They are logged out.",
    othersHelp: "If you forgot to log out somewhere.",
    deleteTitle: "Delete account",
    deleteAll: "Delete everything",
    deleteHelp: "Your account and everything you have planned are deleted right away.",
    deleteAsk: "Delete…",
    deleteQuestion: "Do you want to delete the account and everything you have planned? This can't be undone.",
    deleteYes: "Delete the account",
    deleteNo: "Keep the account",
    legal: ["Privacy", " and ", "terms"],
  },
  report: {
    sent: "Thank you! The report has been sent.",
    send: "Send",
    question: "What did you do, and what happened?",
    help: "What you write is published openly on GitHub, so leave out anything private. Your name and email address are not included.",
  },

  year: {
    daysLeft(left) {
      if (left < 0) return `You have planned ${days(-left)} too many.`
      return left === 0 ? "You have no days left." : `You have ${days(left)} left.`
    },
    ending(atRisk, left, endKey) {
      const which = atRisk < left ? `${number(atRisk)} of them ${isAre(atRisk)}` : atRisk === 1 ? "It is" : "They are"
      return `${which} valid until ${longDate(endKey)}.`
    },
    named: (year) => (year.includes("/") ? `the vacation year ${year}` : year),
    nothingUsed: (year) => `No vacation was entered for ${year}.`,
    past(left, year) {
      if (left < 0) return `You planned ${days(-left)} too many in ${year}.`
      return left === 0 ? `You used all your regular days in ${year}.` : `${ofKind("normal", left)} ${dayWord(left)} ${left === 1 ? "was" : "were"} left over in ${year}.`
    },
    nothingNext: "No time off is planned.",
    ongoing: (name, endKey) => `${name ?? "Time off"} lasts until ${longDate(endKey)}.`,
    upcoming: (name, daysTo) => `${name ?? "Time off"} starts in ${days(daysTo)}.`,
    saving: (n, from, to) => (n === 0 ? `No days from ${from} will be saved.` : `${days(n)} from ${from} will be saved for ${to}.`),
    saved: (n, from) => `${days(n)} from ${from} ${isAre(n)} saved.`,
    savedQuestion: (from) => `Have you already added the days from ${from}?`,
    yes: "Yes",
    noSave: (n) => `No, save ${n}`,
    change: "Change",
    changeSaved: (from) => `Change days from ${from}`,
    expiry: (kind, left, date) => `${ofKind(kind, left)} ${dayWord(left)} ${left === 1 ? "expires" : "expire"} ${shortDate(date)} ${date.slice(0, 4)}.`,

    plan: "Plan vacation",
    saveDays: "Save days",
    list: "Your time off",
    empty: "Press a day in the calendar to plan your first time off.",
    noHolidays: (years) => `Couldn't load the public holidays for ${years.join(", ")}. Some days may be shown wrongly until it works again.`,
  },
  toast: {
    undo: "Undo",
    undone: "The change is undone.",
    planned: (name) => `${name ?? "Your time off"} is planned.`,
    removed: (name) => `${name ?? "Your time off"} is removed.`,
    split: (name, count) => `${name ?? "Your time off"} is split into ${countWord(count)}.`,
    changed: "Your changes are saved.",
    settings: "Your settings are saved.",
  },
  calendar: {
    label: "Calendar",
    show: "Show",
    hide: "Hide",
    accrualYear: "Vacation year",
    calendarYear: "Calendar year",
    previousYear: "Previous year",
    nextYear: "Next year",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    fromTo: (from, to) => `${from} to ${to}`,
    normalDays: (start, end) =>
      `Regular days are for the vacation year ${longDate(start)} ${start.slice(0, 4)} to ${longDate(end)} ${end.slice(0, 4)}.`,
    legend: "The colours in the calendar",
    left: (kind, n) => ({ count: number(n), words: `${KINDS[kind][n === 1 ? "one" : "many"]} left` }),
    redDay: "Public holiday",
    redDayOrEve: "Public holiday or eve",
    halfDayTitle: "Half-day",
  },
  day: {
    workday: "workday",
    halfDay: "half-day",
    vacation: (kind) => `${KINDS[kind].one} vacation day`,
    today: "today",
  },
  marks: {
    work: { label: "Make it a workday", done: (date) => `${longDate(date)} is a workday.` },
    notHalf: { label: "Not a half-day", done: (date) => `${longDate(date)} is no longer a half-day.` },
    free: { label: "Make it a day off", done: (date) => `${longDate(date)} is a day off.` },
    half: { label: "Make it a half-day", done: (date) => `${longDate(date)} is a half-day.` },
  },

  plan: {
    when: "When do you want time off?",
    pressDays: "Press the first and last day.",
    tooFew: (needed, payable) => `${vacationDays(needed)} ${isAre(needed)} needed, but you have ${payable || "none left"}.`,
    shorter: (unused) => `Choose a shorter period${unused.length ? ` or include ${list(unused.map((k) => KINDS[k].many))} days` : ""}.`,
    free: "Costs no vacation days.",
    alreadyPlanned: "These days are already planned.",
    alreadyOff: "You already have that time off.",
    gives: (needed, daysOff) => `${vacationDays(needed)} ${needed === 1 ? "gives" : "give"} ${days(daysOff)} off.`,
    ofWhichPlanned: (n) => `, ${n} already planned.`,
    pressLast: ". Press the last day if you want more.",
    goesFirst: (kind) => `${KINDS[kind].title} days are used first. Press a kind to skip it.`,
    expiringFirst: "Saved days that expire are used first. Press a kind to skip it.",
    whichDays: "Which days may be used",
    usableFrom: (date) => `from ${shortDate(date)}`,
    noneLeft: "none left",
    notUsed: "not used",
    takes: (n) => `uses ${n}`,
    takesOf: (n, left) => `uses ${n} of ${left}`,
    left: (n) => `${number(n)} left`,
    name: "Name (optional)",
    nameExample: "For example Midsummer",
    submit: "Plan",
    submitDays: (n) => `Plan ${days(n)}`,
    suggestions: "Suggested time off",
    pressSuggestion: "Press a suggestion to fill in the days.",
    otherSuggestions: "Other suggestions",
    showCalendar: "Show the calendar",
    showSuggestions: "Show suggestions",
    howLong: "How long",
    lengths: { weekend: "Long weekend", week: "One week", fortnight: "Two weeks" },
    daysOff: (n) => `${days(n)} off`,
  },
  edit: {
    title: (name) => `Change ${name ?? "time off"}`,
    name: "Name",
    from: "From",
    to: "To",
    startEarlier: "Start one day earlier",
    startLater: "Start one day later",
    endEarlier: "End one day earlier",
    endLater: "End one day later",
    removed: "removed",
    putBack: "put back",
    press: {
      kindOrRemove: { hint: "change kind or remove", text: "Press a day to change its kind or remove it." },
      remove: { hint: "remove", text: "Press a day to remove it." },
      kind: { hint: "change kind", text: "Press a day to change its kind." },
    },
    split: (count, spans) => `Becomes ${countWord(count)} vacations${spans.length ? `: ${list(spans)}` : ""}.`,
    allDays: "Change all days",
    removeAll: "Remove all",
  },
  saveDays: {
    title: (year) => `Save days for ${year}`,
    room: (n, year) => `You have ${ofKind("normal", n)} ${dayWord(n)} left in ${year}.`,
    none: "Save no days",
    submit: (n) => `Save ${days(n)}`,
    alreadyPlanned: (n) => `You have already planned ${n} of them.`,
    law: "The Swedish Annual Leave Act (semesterlagen) lets you save days beyond 20 per year, for up to five years. Your agreement may say otherwise.",
    turnOff: "You can turn off automatic saving in the settings.",
  },

  settings: {
    title: "Settings",
    discard: "Do you want to discard your changes?",
    discardYes: "Discard",
    discardNo: "Keep editing",
    workdays: "Working days",
    batches: "Saved and extra days",
    noWorkdays: "Choose at least one day.",

    perYear: "Vacation days per year",
    inYear: (year) => `Vacation days ${year}`,
    onwards: (year) => `${year} onwards`,
    otherThisYear: "Another number this year",
    lowest: (n, savedToo) => `You have already planned ${savedToo ? "or saved " : ""}${n} of them.`,
    yearStarts: "The vacation year starts",
    yearStartsHelp: "That's when you get new days.",
    day: "Day",
    month: "Month",

    autoSave: "Save days automatically",
    autoSaveHelp: "Regular days you don't use move on to the next year.",
    limit: "At most per year",
    limitHelp: "The Swedish Annual Leave Act (semesterlagen) allows days beyond 20. Your agreement may say otherwise.",
    fromYear: (year) => `From ${year}`,
    savedAutomatically: "saved automatically",
    expiresOn: (date) => `valid until ${shortDate(date)} ${date.slice(0, 4)}`,
    neverExpires: "no expiry date",
    changeBatch: (name) => `Change ${name}`,
    kind: "Kind",
    name: "Name",
    storedExample: "For example From 2026",
    extraExample: "For example Overtime",
    remove: "Remove",
    done: "Done",
    add: "Add days",
    plannedFrom: (n) => `You have already planned ${days(n)} from this one.`,

    halfDays: "Half-days",
    halfDaysHelp: "Vacation on a half-day costs a whole day. You can mark other half-days in the calendar.",
    halfDayRules: {
      none: { label: "No half-days", help: null },
      before_all: { label: "Before every public holiday", help: "For example Ascension Day." },
      before_select: { label: "Only certain days", help: "Before Easter, Midsummer, Christmas and New Year, and Walpurgis Night (valborg) on a Friday." },
    },
    eves: "Eves",
    evesOff: "Off without using vacation",
    evesHelp: "Midsummer Eve, Christmas Eve and New Year's Eve. Do you work on any of them, or on another day off? Press it in the calendar.",
    fewer: (label) => `${label}, fewer`,
    more: (label) => `${label}, more`,
  },
  setup: {
    emptyTitle: "Three questions, then your year is ready.",
    emptyText: "How many days you get, which days you work and whether you have saved days.",
    step: (step, of) => `Step ${step} of ${of}`,
    yearSentence: (thisYear, later) =>
      thisYear === later ? `You get ${days(later)} a year.` : `You get ${days(thisYear)} this year and then ${later} a year.`,
    whichDays: "Which days do you work?",
    workSentence: (names, inARow) => `You work ${inARow ? `${names[0]} to ${names.at(-1)}` : list(names)}.`,
    totalSentence: (total) => `You have ${days(total)} to use.`,
    more: (n) => `and ${n} more`,
    yourYear: "Your vacation year",
    yourYearHelp: "It's usually in your employment contract.",
    workHelp: "Other days don't cost any vacation.",
    moreDays: "Do you have more days?",
    moreDaysHelp: "Saved from earlier years, or extra from your employer. You can also add them later.",
    back: "Back",
    next: "Continue",
    finish: "Show my year",
  },

  csv: ["Date", "Kind", "Time off", "Saved or extra days"],

  fields: {
    date: "The date", row: "The row", year: "The year", type: "The kind", day: "The day", choice: "The choice", month: "The month",
    firstDay: "The first day", lastDay: "The last day", count: "The number of days", annualDays: "The number of vacation days",
    halfDayRule: "The half-day rule", eves: "The setting for eves", autoSave: "The setting for saved days", limit: "The most per year",
  },
  errors: {
    connection: "Something went wrong. Check your connection and try again.",
    later: "Something went wrong. Try again in a while.",
    notSetUp: "Finish setting up your vacation first.",
    signedOut: "You are logged out. Log in again.",
    loadYear: "Couldn't load that year. Try again.",
    stale: "Saved, but the year couldn't be updated. Reload the page.",
    load: "Couldn't load your data. Try again.",
    noHolidays: "Couldn't load the public holidays right now. Try again in a while.",

    invalid: (field) => `${field} is invalid.`,
    wholeNumber: (field, min, max) => `${field} must be a whole number between ${min} and ${max}.`,
    halfNumber: (field, min, max) => `${field} must be whole or half days between ${min} and ${max}.`,
    name: "The name is invalid.",
    longName: (max) => `The name can be at most ${max} characters.`,
    vacation: "The time off is invalid.",
    settings: "Invalid settings.",
    batches: "Invalid saved or extra days.",
    workdays: "Choose at least one working day.",

    order: "The first day must be before the last.",
    longVacation: (max) => `The time off can be at most ${max} days.`,
    noKinds: "Choose at least one kind of day.",
    enoughFor: (paid, wanted) => `You have enough days for ${paid} of ${wanted}. Choose a shorter period.`,
    changed: "This time off has changed since you opened it. Close it and open it again.",
    short: "You don't have enough days.",
    hasVacation: "You have vacation that day. Change the vacation instead.",

    notStarted: "That year hasn't started yet.",
    onlyLeft: (n, year) => `You only have ${days(n)} left in ${year}.`,
    usableFrom: (date) => `The days can be used from ${longDate(date)} ${date.slice(0, 4)}. Choose a later date.`,

    saveSettings: "Something went wrong when saving your settings. Try again.",
    noSettings: "Your settings weren't found.",
    saveSetup: "Couldn't save your settings. Try again.",
    saveSetupOffline: "Couldn't save. Check your connection and try again.",
    manyBatches: (max) => `You can have at most ${max} entries of saved and extra days.`,
    noBatch: "The days weren't found. Reload the page.",
    wholeDays: "Enter whole days.",
    batchInUse: (name, n, vacations) => `${name} can't be removed. ${days(n)} ${isAre(n)} planned in ${list(vacations)}.`,

    export: "Couldn't get your data. Try again.",
    signOutOthers: "Couldn't log out the other devices. Try again.",
    deleteAccount: "Couldn't delete the account. Try again.",
    emptyReport: "Write what happened.",
    longReport: (max) => `The text can be at most ${max} characters.`,
    manyReports: "You have already sent several today. Try again tomorrow.",
    report: "Couldn't send it. Try again in a while.",
  },
}
