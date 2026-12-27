"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { InlineError } from "@/components/ui/inline-error"
import { authClient } from "@/lib/auth/client"
import { useCopy } from "@/lib/copy/provider"

export function GoogleButton() {
  const { signIn: say } = useCopy()
  const [state, setState] = useState<"idle" | "leaving" | "failed">("idle")

  // Going back from Google can show this page as it was left.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setState("idle")
    }
    window.addEventListener("pageshow", onPageShow)
    return () => window.removeEventListener("pageshow", onPageShow)
  }, [])

  async function signIn() {
    setState("leaving")
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/planning",
        newUserCallbackURL: "/onboarding",
        errorCallbackURL: "/sign-in",
      })
      // When it works, Google's page is on its way.
      if (error) setState("failed")
    } catch {
      setState("failed")
    }
  }

  return (
    <>
      {state === "failed" && <InlineError>{say.noGoogle}</InlineError>}
      <Button pending={state === "leaving"} onClick={signIn} className="h-[50px] w-full">
        <GoogleMark />
        {say.google}
      </Button>
    </>
  )
}

/** Google's G in one colour, so that it follows the button in both themes. */
const GoogleMark = () => (
  <svg aria-hidden viewBox="0 0 24 24" fill="currentColor">
    <path d="M12.24 10.29v3.4h5.65c-.23 1.47-1.72 4.31-5.65 4.31-3.4 0-6.17-2.82-6.17-6.29s2.77-6.29 6.17-6.29c1.94 0 3.23.83 3.97 1.54l2.7-2.6C17.18 2.74 14.93 1.75 12.24 1.75 6.73 1.75 2.27 6.2 2.27 11.71s4.46 9.96 9.97 9.96c5.75 0 9.57-4.04 9.57-9.74 0-.65-.07-1.15-.16-1.65h-9.41z" />
  </svg>
)
