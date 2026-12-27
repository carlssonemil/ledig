import { getLanguage, pageTitle } from "@/lib/copy/server"
import { EnglishTerms } from "./en"
import { SwedishTerms } from "./sv"

export const generateMetadata = pageTitle((copy) => copy.site.terms)

export default async function TermsPage() {
  return (await getLanguage()) === "en" ? <EnglishTerms /> : <SwedishTerms />
}
