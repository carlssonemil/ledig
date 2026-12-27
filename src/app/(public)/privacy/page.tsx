import { getLanguage, pageTitle } from "@/lib/copy/server"
import { EnglishPrivacy } from "./en"
import { SwedishPrivacy } from "./sv"

export const generateMetadata = pageTitle((copy) => copy.site.privacy)

export default async function PrivacyPage() {
  return (await getLanguage()) === "en" ? <EnglishPrivacy /> : <SwedishPrivacy />
}
