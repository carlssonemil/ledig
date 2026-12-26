"use client"

import { useId, useState } from "react"
import { sendReportAction } from "@/actions/account"
import { Button } from "@/components/ui/button"
import { Dialog, DialogActions, type FinalFocus } from "@/components/ui/dialog"
import { InlineError } from "@/components/ui/inline-error"
import { inputClass } from "@/components/ui/text-field"
import { isRedirecting } from "@/lib/redirecting"
import { useSubmit } from "@/lib/use-submit"
import { cn } from "@/lib/utils"

/** What the user writes becomes a public issue on GitHub. */
export function ReportDialog({ open, onClose, finalFocus }: { open: boolean; onClose: () => void; finalFocus?: FinalFocus }) {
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
        return isRedirecting(e) ? null : "Något gick fel. Kontrollera anslutningen och försök igen."
      }
    })

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Rapportera ett problem"
      size="md"
      finalFocus={finalFocus}
      footer={
        sent ? (
          <DialogActions><Button autoFocus onClick={onClose}>Klar</Button></DialogActions>
        ) : (
          <div className="grid gap-3">
            {error && <InlineError>{error}</InlineError>}
            <DialogActions>
              <Button variant="quiet" disabled={pending} onClick={onClose}>Avbryt</Button>
              <Button disabled={pending || !text.trim()} onClick={() => void send()}>{pending ? "Skickar…" : "Skicka"}</Button>
            </DialogActions>
          </div>
        )
      }
    >
      {sent ? (
        <p role="status">Tack! Rapporten är skickad.</p>
      ) : (
        <div className="grid gap-[7px]">
          <label htmlFor={id} className="text-[15px] font-medium">Vad gjorde du, och vad hände?</label>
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
            Det du skriver publiceras öppet på GitHub, så ta inte med något privat. Ditt namn och din e-postadress följer inte med.
          </p>
        </div>
      )}
    </Dialog>
  )
}
