"use client"

import { useState } from "react"
import { Download, LogOut, Trash2 } from "lucide-react"
import { deleteAccountAction, exportDataAction, signOutOthersAction } from "@/actions/account"
import { Help, Row, Section } from "@/components/settings-fields/section"
import { TextLink } from "@/components/text-link"
import { Button } from "@/components/ui/button"
import { Dialog, DialogActions, type FinalFocus } from "@/components/ui/dialog"
import { InlineError } from "@/components/ui/inline-error"
import { useCopy } from "@/lib/copy/provider"
import { isRedirecting } from "@/lib/redirecting"
import { saveFile } from "@/lib/save-file"
import { todayStockholm } from "@/lib/stockholm"

type Job = "csv" | "json" | "others" | "delete"

/** Export, other logins and deleting the account. */
export function AccountDialog({ open, onClose, finalFocus }: { open: boolean; onClose: () => void; finalFocus?: FinalFocus }) {
  const copy = useCopy()
  const say = copy.account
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
      setProblem({ job, text: copy.errors.connection })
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
      title={copy.menu.account}
      size="md"
      finalFocus={finalFocus}
      footer={
        asking ? (
          <div role="alert" className="grid gap-3">
            <p className="font-medium">{say.deleteQuestion}</p>
            {failed("delete")}
            <DialogActions>
              <Button variant="quiet" className="text-error" pending={busy === "delete"} disabled={busy !== null} onClick={() => run("delete", deleteAccountAction, () => {})}>
                {say.deleteYes}
              </Button>
              <Button autoFocus disabled={busy !== null} onClick={() => setAsking(false)}>{say.deleteNo}</Button>
            </DialogActions>
          </div>
        ) : (
          <DialogActions>
            <Button onClick={onClose}>{copy.done}</Button>
          </DialogActions>
        )
      }
    >
      <div className="-mt-5">
        <Section title={say.yourData}>
          <Row>
            <span>{copy.vacationDaysTitle}<Help>{say.spreadsheet}</Help></span>
            <Button variant="quiet" className="bg-field" pending={busy === "csv"} disabled={busy !== null} onClick={() => save("csv")}><Download aria-hidden />{say.download}</Button>
          </Row>
          <Row>
            <span>{say.fullCopy}<Help>{say.fullCopyHelp}</Help></span>
            <Button variant="quiet" className="bg-field" pending={busy === "json"} disabled={busy !== null} onClick={() => save("json")}><Download aria-hidden />{say.download}</Button>
          </Row>
          {failed("csv", "json")}
        </Section>
        <Section title={say.logins}>
          <Row>
            <span role="status">
              {say.otherDevices}
              <Help>{othersOut ? say.othersOut : say.othersHelp}</Help>
            </span>
            <Button variant="quiet" className="bg-field" pending={busy === "others"} disabled={busy !== null || othersOut} onClick={() => run("others", signOutOthersAction, () => setOthersOut(true))}>
              <LogOut aria-hidden />
              {copy.menu.signOut}
            </Button>
          </Row>
          {failed("others")}
        </Section>
        <Section title={say.deleteTitle}>
          <Row>
            <span>{say.deleteAll}<Help>{say.deleteHelp}</Help></span>
            <Button variant="quiet" className="bg-field text-error" disabled={busy !== null || asking} onClick={() => setAsking(true)}><Trash2 aria-hidden />{say.deleteAsk}</Button>
          </Row>
        </Section>
        <p className="border-t border-hairline pt-4 text-[15px] text-ink-mute">
          <TextLink href="/privacy">{say.legal[0]}</TextLink>{say.legal[1]}<TextLink href="/terms">{say.legal[2]}</TextLink>
        </p>
      </div>
    </Dialog>
  )
}
