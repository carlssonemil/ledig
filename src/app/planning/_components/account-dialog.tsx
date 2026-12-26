"use client"

import { useState } from "react"
import { Download, LogOut, Trash2 } from "lucide-react"
import { deleteAccountAction, exportDataAction, signOutOthersAction } from "@/actions/account"
import { Help, Row, Section } from "@/components/settings-fields/section"
import { TextLink } from "@/components/text-link"
import { Button } from "@/components/ui/button"
import { Dialog, DialogActions, type FinalFocus } from "@/components/ui/dialog"
import { InlineError } from "@/components/ui/inline-error"
import { isRedirecting } from "@/lib/redirecting"
import { saveFile } from "@/lib/save-file"
import { todayStockholm } from "@/lib/stockholm"

const CONNECTION = "Något gick fel. Kontrollera anslutningen och försök igen."

type Job = "csv" | "json" | "others" | "delete"

/** Export, other logins and deleting the account. */
export function AccountDialog({ open, onClose, finalFocus }: { open: boolean; onClose: () => void; finalFocus?: FinalFocus }) {
  const [busy, setBusy] = useState<Job | null>(null)
  const [problem, setProblem] = useState<{ job: Job; text: string } | null>(null)
  const [othersOut, setOthersOut] = useState(false)
  /** Asked to delete the account. */
  const [asking, setAsking] = useState(false)

  async function run<R extends object>(job: Job, action: () => Promise<R | { error: string }>, done: (result: R) => void) {
    setBusy(job)
    setProblem(null)
    try {
      const result = await action()
      if ("error" in result) setProblem({ job, text: String(result.error) })
      else done(result)
    } catch (e) {
      // Another page is on its way, so the buttons stay off.
      if (isRedirecting(e)) return
      setProblem({ job, text: CONNECTION })
    }
    setBusy(null)
  }

  const save = (kind: "csv" | "json") =>
    run(kind, exportDataAction, (files: { csv: string; json: string }) =>
      saveFile(`ledig-${todayStockholm()}.${kind}`, files[kind], kind === "csv" ? "text/csv" : "application/json"),
    )
  const failed = (...jobs: Job[]) => problem && jobs.includes(problem.job) && <InlineError className="pb-2.5">{problem.text}</InlineError>

  return (
    <Dialog
      open={open}
      onClose={() => busy !== "delete" && onClose()}
      title="Konto"
      size="md"
      finalFocus={finalFocus}
      footer={
        asking ? (
          <div role="alert" className="grid gap-3">
            <p className="font-medium">Vill du ta bort kontot och allt du har planerat? Det går inte att ångra.</p>
            {failed("delete")}
            <DialogActions>
              <Button variant="quiet" className="text-error" pending={busy === "delete"} disabled={busy !== null} onClick={() => run("delete", deleteAccountAction, () => {})}>
                Ta bort kontot
              </Button>
              <Button autoFocus disabled={busy !== null} onClick={() => setAsking(false)}>Behåll kontot</Button>
            </DialogActions>
          </div>
        ) : (
          <DialogActions>
            <Button onClick={onClose}>Klar</Button>
          </DialogActions>
        )
      }
    >
      <div className="-mt-5">
        <Section title="Dina uppgifter">
          <Row>
            <span>Semesterdagar<Help>En rad per dag, till Excel eller Numbers.</Help></span>
            <Button variant="quiet" className="bg-field" pending={busy === "csv"} disabled={busy !== null} onClick={() => save("csv")}><Download aria-hidden />Ladda ner</Button>
          </Row>
          <Row>
            <span>Fullständig kopia<Help>Allt du har sparat, som JSON.</Help></span>
            <Button variant="quiet" className="bg-field" pending={busy === "json"} disabled={busy !== null} onClick={() => save("json")}><Download aria-hidden />Ladda ner</Button>
          </Row>
          {failed("csv", "json")}
        </Section>
        <Section title="Inloggningar">
          <Row>
            <span role="status">
              Andra enheter
              <Help>{othersOut ? "De är utloggade." : "Om du har glömt att logga ut någonstans."}</Help>
            </span>
            <Button variant="quiet" className="bg-field" pending={busy === "others"} disabled={busy !== null || othersOut} onClick={() => run("others", signOutOthersAction, () => setOthersOut(true))}>
              <LogOut aria-hidden />
              Logga ut
            </Button>
          </Row>
          {failed("others")}
        </Section>
        <Section title="Ta bort konto">
          <Row>
            <span>Ta bort allt<Help>Kontot och allt du har planerat försvinner direkt.</Help></span>
            <Button variant="quiet" className="bg-field text-error" disabled={busy !== null || asking} onClick={() => setAsking(true)}><Trash2 aria-hidden />Ta bort…</Button>
          </Row>
        </Section>
        <p className="border-t border-hairline pt-4 text-[15px] text-ink-mute">
          <TextLink href="/privacy">Integritet</TextLink> och <TextLink href="/terms">villkor</TextLink>
        </p>
      </div>
    </Dialog>
  )
}
