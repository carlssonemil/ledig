import { redirect } from "next/navigation"
import { hasActiveSession } from "@/lib/auth/server"
import { AuthScreen } from "../_components/auth-screen"
import { SignUpForm } from "./sign-up-form"

export default async function SignUpPage() {
  if (await hasActiveSession()) redirect("/planning")
  return (
    <AuthScreen question="När är du ledig nästa gång?" title="Skapa konto">
      <SignUpForm />
    </AuthScreen>
  )
}
