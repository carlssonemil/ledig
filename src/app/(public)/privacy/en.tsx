import { TextLink } from "@/components/text-link"
import { Contact, List, Section, Title, TRANSLATION } from "../text"

/** A translation of `sv.tsx`, which is the one that applies. */
export function EnglishPrivacy() {
  return (
    <>
      <Title notes={["Updated 27 December 2026", TRANSLATION]}>Privacy</Title>

      <Section title="In short">
        <p>
          Ledig saves what you plan so that it can show it to you. There are no ads and no tracking. Your data is never sold, and your
          employer can&apos;t see it. You can download or delete everything under Account in the menu.
        </p>
      </Section>

      <Section title="Who is responsible">
        <p>Ledig is run by Emil Carlsson, a private individual in Sweden. Write to <Contact /> if you have questions about anything on this page.</p>
      </Section>

      <Section title="What is saved">
        <List>
          <li>
            <b>From Google when you log in:</b> your name, your email address, the address of your profile picture and the keys that
            Google gives Ledig for the login. Ledig can&apos;t see your password or anything else in your Google account.
          </li>
          <li><b>What you plan:</b> your vacation days, what you call them and days you have marked.</li>
          <li><b>Your settings:</b> the number of days, when your vacation year starts, your working days, your saved and extra days and whether days are saved automatically.</li>
          <li>
            <b>For each login:</b> when it was made, your IP address and which browser you use. IP addresses are also used to stop too
            many login attempts.
          </li>
        </List>
      </Section>

      <Section title="Why">
        <p>
          The data from Google is used to log you in and show your name. What you plan is used to show your year and count your days. Both
          are needed to give you the service you have asked for, under the agreement between you and Ledig.
        </p>
        <p>
          IP addresses, browser details and error reports are needed to protect accounts and keep Ledig running. That is a legitimate
          interest under the General Data Protection Regulation (GDPR).
        </p>
      </Section>

      <Section title="Who handles the data">
        <p>Ledig uses these companies:</p>
        <List>
          <li><b>Neon</b> stores the database, in Germany.</li>
          <li><b>Vercel</b> runs the app, in Germany. They keep technical logs for a short time, and these can include IP addresses.</li>
          <li><b>Google</b> confirms who you are when you log in.</li>
          <li>
            <b>Sentry</b> gets a report when something breaks, in Germany. It says what went wrong, on which page, your browser and your
            country. Your name, your email address, your IP address and what you have planned are not included.
          </li>
          <li>
            <b>GitHub</b> stores the backups. They are encrypted before they get there, and GitHub doesn&apos;t have the key. The files
            are public, but they can&apos;t be read without the key.
          </li>
        </List>
        <p>
          Several of the companies are American, so some data may be handled outside the EU. In that case the EU&apos;s standard
          contractual clauses or the data privacy framework between the EU and the US apply.
        </p>
      </Section>

      <Section title="When you report a problem">
        <p>
          What you write under Report a problem is published openly on GitHub, together with which browser you use and a code that tells
          you apart from others. The code doesn&apos;t show who you are. Your name and your email address are never included. Reports stay
          even if you delete your account. Write to <Contact /> if you want one removed.
        </p>
      </Section>

      <Section title="How long the data is kept">
        <p>
          What you save stays until you remove it. When you delete your account, everything in it disappears from the app at once. The
          database&apos;s history can keep it for up to 6 hours, and the encrypted backups for up to 30 days. They are only used to
          recover data when something has gone wrong.
        </p>
        <p>
          Details about a login are deleted when you log out and are never in the backups. Error reports are kept for at most 90 days.
        </p>
      </Section>

      <Section title="Cookies">
        <p>
          Ledig only uses cookies that are needed to log you in, keep you logged in and remember which language you have chosen. The
          browser also remembers whether you have chosen a light or dark appearance. None of it follows you to other websites.
        </p>
      </Section>

      <Section title="Your rights">
        <p>
          You can see, change, download and delete your data in the app. You can also write to <Contact /> if you want help with that, or
          want to object to how the data is used or restrict it.
        </p>
        <p>
          If you think Ledig handles your data wrongly, you can complain to the{" "}
          <TextLink href="https://www.imy.se/en/">Swedish Authority for Privacy Protection (IMY)</TextLink>.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          When this page changes, so does the date at the top. If the change matters to you, you will be told in Ledig before it applies.
          Read the <TextLink href="/terms">terms</TextLink> too.
        </p>
      </Section>
    </>
  )
}
