"use client"

import { useId, useState } from "react"
import { sendReportAction } from "@/actions/account"
import { Button } from "@/components/ui/button"
import { Dialog, DialogActions, type FinalFocus } from "@/components/ui/dialog"
import { InlineError } from "@/components/ui/inline-error"
import { inputClass } from "@/components/ui/text-field"
import { useCopy } from "@/lib/copy/provider"
import { isRedirecting } from "@/lib/redirecting"
import { useSubmit } from "@/lib/use-submit"
import { cn } from "@/lib/utils"

/** What the user writes becomes a public issue on GitHub. */
export function ReportDialog({ open, onClose, finalFocus }: { open: boolean; onClose: () => void; finalFocus?: FinalFocus }) {
  const copy = useCopy()
  const id = useId()
  const [text, setText] = useState("")
  const [sent, setSent] = useState(false)
  const { pending, error, submit } = useSubmit()

  const send = () =>
    submit(async () => {
      try {
        const result = await sendReportAction(text)
        if ("error" in result) return result.error
        setSent(true)
        return null
      } catch (e) {
        return isRedirecting(e) ? null : copy.errors.connection
      }
    })

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={copy.menu.report}
      size="md"
      finalFocus={finalFocus}
      footer={
        sent ? (
          <DialogActions><Button autoFocus onClick={onClose}>{copy.done}</Button></DialogActions>
        ) : (
          <div className="grid gap-3">
            {error && <InlineError>{error}</InlineError>}
            <DialogActions>
              <Button variant="quiet" disabled={pending} onClick={onClose}>{copy.cancel}</Button>
              <Button pending={pending} disabled={!text.trim()} onClick={() => void send()}>{copy.report.send}</Button>
            </DialogActions>
          </div>
        )
      }
    >
      {sent ? (
        <p role="status">{copy.report.sent}</p>
      ) : (
        <div className="grid gap-[7px]">
          <label htmlFor={id} className="text-[15px] font-medium">{copy.report.question}</label>
          <textarea
            id={id}
            aria-describedby={`${id}-hint`}
            // The same as MAX_REPORT_LENGTH on the server
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={cn(inputClass, "h-36 resize-none py-3")}
          />
          <p id={`${id}-hint`} className="text-sm text-ink-mute">
            {copy.report.help}
          </p>
        </div>
      )}
    </Dialog>
  )
}
