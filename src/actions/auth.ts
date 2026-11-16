"use server"

import { auth } from "@/lib/auth/server"
import { redirect } from "next/navigation"

type ActionState = { error: string } | null

const field = (formData: FormData | null | undefined, key: string): string => {
  const v = formData?.get(key)
  return typeof v === "string" ? v : ""
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function signUpAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const name = field(formData, "name").trim()
  const email = field(formData, "email").trim().toLowerCase()
  const password = field(formData, "password")

  if (!name || !email || !password) return { error: "Alla fält är obligatoriska." }
  if (!EMAIL.test(email)) return { error: "Ange en giltig e-postadress." }
  if (password.length < 8) return { error: "Lösenordet måste vara minst 8 tecken." }

  let failed = false
  try {
    const { error } = await auth.signUp.email({ email, name, password })
    failed = !!error
  } catch (e) {
    console.error("signUpAction failed", e)
    failed = true
  }
  // Generic on purpose: a specific message would reveal whether the address already has an account.
  if (failed) return { error: "Det gick inte att skapa kontot. Kontrollera uppgifterna och försök igen." }

  redirect("/onboarding")
}

export async function signInAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = field(formData, "email").trim().toLowerCase()
  const password = field(formData, "password")
  if (!email || !password) return { error: "Fyll i e-post och lösenord." }

  try {
    const { error } = await auth.signIn.email({ email, password })
    if (error) return { error: "Fel e-post eller lösenord." }
  } catch (e) {
    console.error("signInAction failed", e)
    return { error: "Något gick fel. Försök igen om en stund." }
  }

  redirect("/planning")
}
