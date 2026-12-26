import type { Metadata } from "next"
import { TextLink } from "@/components/text-link"
import { Contact, List, Section, Title } from "../text"

export const metadata: Metadata = { title: "Villkor" }

export default function TermsPage() {
  return (
    <>
      <Title updated="26 december 2026">Villkor</Title>

      <Section title="Vad Ledig är">
        <p>
          Ledig är en gratis tjänst för att planera din semester. Den drivs av Emil Carlsson, en privatperson i Sverige. När du skapar
          ett konto godkänner du de här villkoren.
        </p>
      </Section>

      <Section title="Ditt konto">
        <p>Du behöver ett Google-konto och måste ha fyllt 16 år. Du kan ta bort ditt konto när du vill, under Konto i menyn.</p>
      </Section>

      <Section title="Stäm av med din arbetsgivare">
        <p>
          Ledig är inte kopplat till din arbetsgivare. Att planera en ledighet här är inte att ansöka om den. Dagarna räknas ut från det
          du själv har fyllt i, och röda dagar hämtas från en extern tjänst. Det är din arbetsgivares uppgifter som gäller, så kontrollera
          dem innan du bokar något.
        </p>
      </Section>

      <Section title="Dina uppgifter">
        <p>
          Det du sparar är ditt. Ledig använder det bara för att visa tjänsten för dig. Vad som sparas och vilka som hanterar det står på
          sidan om <TextLink href="/privacy">integritet</TextLink>.
        </p>
      </Section>

      <Section title="Det här är inte tillåtet">
        <List>
          <li>Att försöka komma åt andras uppgifter</li>
          <li>Att störa eller överbelasta tjänsten</li>
          <li>Att använda Ledig till något olagligt</li>
        </List>
        <p>Konton som gör det kan stängas av.</p>
      </Section>

      <Section title="Inga garantier">
        <p>
          Ledig erbjuds i befintligt skick. Tjänsten kan ha fel, ligga nere eller förlora uppgifter, så ladda ner en kopia ibland om din
          planering är viktig för dig. Så långt lagen tillåter ansvarar Emil Carlsson inte för förluster som beror på att du har använt
          Ledig. Inget här begränsar de rättigheter du har som konsument.
        </p>
      </Section>

      <Section title="Ändringar">
        <p>
          Ledig kan ändras eller läggas ner. Läggs tjänsten ner får du veta det i appen i god tid, så att du hinner ladda ner dina
          uppgifter. Om villkoren ändras på ett sätt som är viktigt för dig får du veta det innan ändringen gäller.
        </p>
      </Section>

      <Section title="Lag och kontakt">
        <p>Svensk lag gäller. Har du frågor? Skriv till <Contact />.</p>
      </Section>
    </>
  )
}
