/** English names of the Swedish holidays, by the names they have in the code and the database. */
export const HOLIDAYS: Record<string, string> = {
  Nyårsdagen: "New Year's Day",
  "Trettondedag jul": "Epiphany",
  Långfredagen: "Good Friday",
  Påskafton: "Easter Eve",
  Påskdagen: "Easter Sunday",
  "Annandag påsk": "Easter Monday",
  "Första maj": "May Day",
  "Kristi himmelsfärdsdag": "Ascension Day",
  Pingstafton: "Whitsun Eve",
  Pingstdagen: "Whit Sunday",
  "Sveriges nationaldag": "National Day of Sweden",
  Midsommarafton: "Midsummer Eve",
  Midsommardagen: "Midsummer Day",
  "Alla helgons dag": "All Saints' Day",
  Julafton: "Christmas Eve",
  Juldagen: "Christmas Day",
  "Annandag jul": "Boxing Day",
  Nyårsafton: "New Year's Eve",
}

/** What suggestions are named after. Any other goes by the holiday's own name. */
export const OCCASIONS: Record<string, string> = {
  Jul: "Christmas",
  Nyår: "New Year",
  "Jul och nyår": "Christmas and New Year",
  Trettonhelgen: "Epiphany",
  Påsk: "Easter",
  "Kristi himmelsfärd": "Ascension Day",
  Midsommar: "Midsummer",
  Nationaldagen: "National Day",
  Ledighet: "Time off",
}

/** The vacations in the example year on the landing page. */
export const EXAMPLES: Record<string, string> = {
  "Påsk i fjällen": "Easter in the mountains",
  "Kristi himmel": "Ascension Day",
  Sommar: "Summer",
  Höstlov: "Autumn break",
  "Jul och nyår": "Christmas and New Year",
}
