"use client"

import { useCallback, useEffect, useSyncExternalStore } from "react"
import { THEME_STORAGE_KEY, parseThemePreference, resolveTheme, type ThemePreference } from "@/lib/theme"

function applyToDocument(pref: ThemePreference) {
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches
  const theme = resolveTheme(pref, systemDark)
  document.documentElement.classList.toggle("dark", theme === "dark")
  document.documentElement.style.colorScheme = theme
}

function readStored(): ThemePreference {
  try {
    return parseThemePreference(localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return "system"
  }
}

// Storage is the source of truth; `memory` covers browsers where it is unavailable (preference lasts for this page view).
let memory: ThemePreference | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  window.addEventListener("storage", onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener("storage", onChange)
  }
}

const getSnapshot = () => memory ?? readStored()

export function useThemePreference(): [ThemePreference, (pref: ThemePreference) => void] {
  // The server and the first client render report "system"; React then switches to the stored value.
  const preference = useSyncExternalStore(subscribe, getSnapshot, () => "system" as ThemePreference)

  useEffect(() => {
    if (preference !== "system") return
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    const onChange = () => applyToDocument("system")
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [preference])

  const setPreference = useCallback((pref: ThemePreference) => {
    memory = null
    try {
      localStorage.setItem(THEME_STORAGE_KEY, pref)
    } catch {
      memory = pref // storage unavailable: preference lasts for this page view only
    }
    applyToDocument(pref)
    notify()
  }, [])

  return [preference, setPreference]
}
