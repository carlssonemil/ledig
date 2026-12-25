"use client"

import { useActionState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { signInAction } from "@/actions/auth"
import { InlineError } from "@/components/ui/inline-error"
import { TextField } from "@/components/ui/text-field"

export function SignInForm() {
  const [state, formAction, isPending] = useActionState(signInAction, null)

  return (
    <form action={formAction} className="grid gap-[18px]">
      <TextField
        label="E-post"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="namn@exempel.se"
        required
      />

      <TextField
        label="Lösenord"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />

      {state?.error && (
        <InlineError>{state.error}</InlineError>
      )}

      <Button
        type="submit"
        disabled={isPending}
        className="mt-1 h-[50px]"
      >
        {isPending ? "Loggar in…" : "Logga in"}
      </Button>

      <p className="text-ink-mute">
        Ny här?{" "}
        <Link href="/sign-up" className="font-medium text-ink underline decoration-cell-off underline-offset-4">
          Skapa konto
        </Link>
      </p>
    </form>
  )
}
