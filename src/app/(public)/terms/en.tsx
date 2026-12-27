import { TextLink } from "@/components/text-link"
import { Contact, List, Section, Title, TRANSLATION } from "../text"

/** A translation of `sv.tsx`, which is the one that applies. */
export function EnglishTerms() {
  return (
    <>
      <Title notes={["Updated 26 December 2026", TRANSLATION]}>Terms</Title>

      <Section title="What Ledig is">
        <p>
          Ledig is a free service for planning your vacation. It is run by Emil Carlsson, a private individual in Sweden. When you
          create an account you accept these terms.
        </p>
      </Section>

      <Section title="Your account">
        <p>You need a Google account and must be at least 16 years old. You can delete your account whenever you like, under Account in the menu.</p>
      </Section>

      <Section title="Check with your employer">
        <p>
          Ledig is not connected to your employer. Planning time off here is not the same as applying for it. The days are worked out
          from what you have entered yourself, and public holidays come from an external service. Your employer&apos;s records are the
          ones that count, so check them before you book anything.
        </p>
      </Section>

      <Section title="Your data">
        <p>
          What you save is yours. Ledig only uses it to provide the service to you. What is saved and who handles it is described on the
          page about <TextLink href="/privacy">privacy</TextLink>.
        </p>
      </Section>

      <Section title="What is not allowed">
        <List>
          <li>Trying to access other people&apos;s data</li>
          <li>Disrupting or overloading the service</li>
          <li>Using Ledig for anything illegal</li>
        </List>
        <p>Accounts that do this can be closed.</p>
      </Section>

      <Section title="No guarantees">
        <p>
          Ledig is provided as it is. The service can have errors, be down or lose data, so download a copy now and then if your planning
          is important to you. As far as the law allows, Emil Carlsson is not liable for losses caused by your use of Ledig. Nothing here
          limits the rights you have as a consumer.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          Ledig can be changed or shut down. If the service is shut down you will be told in the app in good time, so that you can
          download your data. If the terms change in a way that matters to you, you will be told before the change applies.
        </p>
      </Section>

      <Section title="Law and contact">
        <p>Swedish law applies. Do you have questions? Write to <Contact />.</p>
      </Section>
    </>
  )
}
