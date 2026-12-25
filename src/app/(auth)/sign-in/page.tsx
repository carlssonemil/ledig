import { redirect } from "next/navigation"
import { hasActiveSession } from "@/lib/auth/server"
import { AuthScreen } from "../_components/auth-screen"
import { SignInForm } from "./sign-in-form"

export default async function SignInPage() {
  if (await hasActiveSession()) redirect("/planning")
  return (
    <AuthScreen question="Hur många dagar har du kvar?" title="Logga in">
      <SignInForm />
    </AuthScreen>
  )
}
