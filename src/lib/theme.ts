export type ThemePreference = "system" | "light" | "dark"

export const THEME_STORAGE_KEY = "semester-theme"

export function parseThemePreference(raw: string | null | undefined): ThemePreference {
  return raw === "light" || raw === "dark" || raw === "system" ? raw : "system"
}

export function resolveTheme(pref: ThemePreference, systemDark: boolean): "light" | "dark" {
  if (pref === "system") return systemDark ? "dark" : "light"
  return pref
}

/**
 * Runs in <head> before first paint so there is no light→dark flash.
 * Self-contained: only touches document, localStorage and window, and never throws.
 */
export const themeInitScript = `(function(){try{var s=null;try{s=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}var p=(s==="light"||s==="dark")?s:"system";var d=p==="dark"||(p==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light"}catch(e){}})();`
