"use client"

import { useActionState } from "react"
import Link from "next/link"
import { AuthInput } from "@/components/auth/auth-input"
import { Button } from "@/components/ui/button"
import { signInAction } from "@/actions/auth"
import { InlineError } from "@/components/ui/inline-error"

export function SignInForm() {
  const [state, formAction, isPending] = useActionState(signInAction, null)

  return (
    <form action={formAction} className="flex flex-col gap-[22px]">
      <AuthInput
        label="E-post"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="namn@exempel.se"
        required
      />

      <AuthInput
        label="Lösenord"
        name="password"
        type="password"
        autoComplete="current-password"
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
        className="h-11 w-full"
      >
        {isPending ? "Loggar in…" : "Logga in"}
      </Button>

      <p className="mt-4 text-sm text-ink-mute">
        Ny här?{" "}
        <Link href="/sign-up" className="font-semibold text-accent">
          Skapa ett konto
        </Link>
      </p>
    </form>
  )
}
