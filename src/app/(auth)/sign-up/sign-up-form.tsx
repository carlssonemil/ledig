"use client"

import { useActionState, useState } from "react"
import Link from "next/link"
import { AuthInput } from "@/components/auth/auth-input"
import { Button } from "@/components/ui/button"
import { signUpAction } from "@/actions/auth"
import { InlineError } from "@/components/ui/inline-error"

export function SignUpForm() {
  const [state, formAction, isPending] = useActionState(signUpAction, null)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <AuthInput
        label="Namn"
        name="name"
        type="text"
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <AuthInput
        label="E-post"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />

      <AuthInput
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
        <InlineError className="text-sm">{state.error}</InlineError>
      )}

      <Button
        type="submit"
        disabled={isPending}
        size="lg"
        rounded="pill"
        className="mt-2 h-11 w-full"
      >
        {isPending ? "Skapar konto…" : "Skapa konto"}
      </Button>

      <p className="text-xs leading-relaxed text-ink-mute">
        Vi delar aldrig dina dagar med din arbetsgivare.
      </p>

      <p className="mt-4 text-sm text-ink-mute">
        Har du redan ett konto?{" "}
        <Link href="/sign-in" className="font-semibold text-accent">
          Logga in
        </Link>
      </p>
    </form>
  )
}
