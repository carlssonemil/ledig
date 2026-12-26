import type { Metadata } from "next"
import { TextLink } from "@/components/text-link"
import { Contact, List, Section, Title } from "../text"

export const metadata: Metadata = { title: "Integritet" }

export default function PrivacyPage() {
  return (
    <>
      <Title updated="26 december 2026">Integritet</Title>

      <Section title="I korthet">
        <p>
          Ledig sparar det du planerar för att kunna visa det för dig. Här finns ingen reklam och ingen spårning. Dina uppgifter
          säljs aldrig och din arbetsgivare får inte se dem. Du kan ladda ner eller ta bort allt under Konto i menyn.
        </p>
      </Section>

      <Section title="Vem som ansvarar">
        <p>Ledig drivs av Emil Carlsson, en privatperson i Sverige. Skriv till <Contact /> om du undrar över något på den här sidan.</p>
      </Section>

      <Section title="Vad som sparas">
        <List>
          <li>
            <b>Från Google när du loggar in:</b> ditt namn, din e-postadress, adressen till din profilbild och de nycklar som Google
            ger Ledig för inloggningen. Ledig kan inte se ditt lösenord eller något annat i ditt Google-konto.
          </li>
          <li><b>Det du planerar:</b> dina semesterdagar, vad du kallar dem och dagar du har markerat.</li>
          <li><b>Dina inställningar:</b> antal dagar, när semesteråret börjar, dina arbetsdagar, dina sparade och extra dagar och om dagar ska sparas automatiskt.</li>
          <li>
            <b>För varje inloggning:</b> när den gjordes, din IP-adress och vilken webbläsare du använder. IP-adresser används också
            för att stoppa för många inloggningsförsök.
          </li>
        </List>
      </Section>

      <Section title="Varför">
        <p>
          Uppgifterna från Google används för att logga in dig och visa ditt namn. Det du planerar används för att visa ditt år och
          räkna dina dagar. Båda behövs för att ge dig tjänsten du har bett om, enligt avtalet mellan dig och Ledig.
        </p>
        <p>
          IP-adresser, uppgifter om webbläsaren och felrapporter behövs för att skydda konton och hålla Ledig igång. Det är ett
          berättigat intresse enligt dataskyddsförordningen (GDPR).
        </p>
      </Section>

      <Section title="Vilka som hanterar uppgifterna">
        <p>Ledig använder de här företagen:</p>
        <List>
          <li><b>Neon</b> lagrar databasen, i Tyskland.</li>
          <li><b>Vercel</b> kör appen, i Tyskland. De sparar tekniska loggar en kort tid och där kan IP-adresser finnas med.</li>
          <li><b>Google</b> bekräftar vem du är när du loggar in.</li>
          <li>
            <b>Sentry</b> får en rapport när något går sönder, i Tyskland. I den står vad som gick fel, på vilken sida, din webbläsare
            och ditt land. Ditt namn, din e-postadress, din IP-adress och det du har planerat är inte med.
          </li>
          <li>
            <b>GitHub</b> lagrar säkerhetskopiorna. De är krypterade innan de kommer dit och GitHub har inte nyckeln. Filerna ligger
            öppet, men utan nyckeln går de inte att läsa.
          </li>
        </List>
        <p>
          Flera av företagen är amerikanska, så en del uppgifter kan hanteras utanför EU. Då gäller EU:s standardavtal eller avtalet om
          dataskydd mellan EU och USA.
        </p>
      </Section>

      <Section title="När du rapporterar ett problem">
        <p>
          Det du skriver under Rapportera ett problem publiceras öppet på GitHub, tillsammans med vilken webbläsare du använder och en
          kod som skiljer dig från andra. Koden visar inte vem du är. Ditt namn och din e-postadress följer aldrig med. Rapporter finns
          kvar även om du tar bort ditt konto. Skriv till <Contact /> om du vill ha bort en.
        </p>
      </Section>

      <Section title="Hur länge uppgifterna sparas">
        <p>
          Det du sparar finns kvar tills du tar bort det. När du tar bort ditt konto försvinner allt i det direkt från appen. Databasens
          historik kan ha det kvar i upp till 6 timmar och de krypterade säkerhetskopiorna i upp till 30 dagar. De används bara för att
          få tillbaka uppgifter när något har gått fel.
        </p>
        <p>
          Uppgifter om en inloggning tas bort när du loggar ut och finns aldrig i säkerhetskopiorna. Felrapporter sparas i högst 90
          dagar.
        </p>
      </Section>

      <Section title="Kakor">
        <p>
          Ledig använder bara kakor som behövs för att logga in dig och hålla dig inloggad. Webbläsaren minns också om du har valt ljust
          eller mörkt utseende. Inget av det följer dig till andra webbplatser.
        </p>
      </Section>

      <Section title="Dina rättigheter">
        <p>
          Du kan se, ändra, ladda ner och ta bort dina uppgifter i appen. Du kan också skriva till <Contact /> om du vill ha hjälp med
          det, invända mot hur uppgifterna används eller begränsa det.
        </p>
        <p>
          Tycker du att Ledig hanterar dina uppgifter fel kan du klaga hos{" "}
          <TextLink href="https://www.imy.se">Integritetsskyddsmyndigheten (IMY)</TextLink>.
        </p>
      </Section>

      <Section title="Ändringar">
        <p>
          När sidan ändras gör datumet högst upp det också. Om ändringen är viktig för dig får du veta det i Ledig innan den börjar
          gälla. Läs även <TextLink href="/terms">villkoren</TextLink>.
        </p>
      </Section>
    </>
  )
}
