"use client"

import { useState } from "react"

/** Saving from a dialog or form: `save` resolves to an error text, or null when it worked. */
export function useSubmit() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (save: () => Promise<string | null>) => {
    setPending(true)
    setError(null)
    const problem = await save()
    // After a success the dialog closes; its buttons stay off while it fades out.
    if (problem === null) return
    setError(problem)
    setPending(false)
  }
  return { pending, error, submit }
}
