"use client"

import { useActionState, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { signUpAction } from "@/actions/auth"
import { InlineError } from "@/components/ui/inline-error"
import { TextField } from "@/components/ui/text-field"

export function SignUpForm() {
  const [state, formAction, isPending] = useActionState(signUpAction, null)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  return (
    <form action={formAction} className="grid gap-[18px]">
      <TextField
        label="Namn"
        name="name"
        type="text"
        autoComplete="name"
        placeholder="Ditt namn"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <TextField
        label="E-post"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="namn@exempel.se"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />

      <TextField
        label="Lösenord"
        name="password"
        type="password"
        hint="Minst 8 tecken"
        autoComplete="new-password"
        minLength={8}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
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
        {isPending ? "Skapar konto…" : "Skapa konto"}
      </Button>

      <p className="text-ink-mute">
        Har du redan ett konto?{" "}
        <Link href="/sign-in" className="font-medium text-ink underline decoration-cell-off underline-offset-4">
          Logga in
        </Link>
      </p>
    </form>
  )
}
