import { useState, useTransition } from "react"
import { setLanguageAction } from "@/actions/language"
import type { Language } from "./language"
import { useCopy } from "./provider"

/** Switches language. `target` is the pressed one until the page is there in it. */
export function useLanguageChange() {
  const { language } = useCopy()
  const [pending, startTransition] = useTransition()
  const [target, setTarget] = useState<Language | null>(null)
  const [failed, setFailed] = useState(false)

  const change = (to: Language) => {
    if (pending || to === language) return
    setTarget(to)
    setFailed(false)
    startTransition(async () => {
      try {
        await setLanguageAction(to)
      } catch {
        // No connection. Without this the whole page would become the error page.
        startTransition(() => setFailed(true))
      }
    })
  }
  return { language: pending && target ? target : language, pending, failed, change }
}
