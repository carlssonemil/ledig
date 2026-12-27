"use client"

import { useCallback, useImperativeHandle, useRef, useState, type Ref } from "react"
import { useRouter } from "next/navigation"
import { Popover } from "@base-ui/react/popover"
import { LogOut, MessageSquareWarning, Monitor, Moon, SlidersHorizontal, Sun, UserRound } from "lucide-react"
import { InlineError } from "@/components/ui/inline-error"
import { Spinner } from "@/components/ui/spinner"
import { Segmented } from "@/components/ui/segmented"
import { authClient } from "@/lib/auth/client"
import { LANGUAGES } from "@/lib/copy/language"
import { useCopy } from "@/lib/copy/provider"
import type { Copy } from "@/lib/copy/sv"
import { useLanguageChange } from "@/lib/copy/use-language-change"
import type { ThemePreference } from "@/lib/theme"
import { useThemePreference } from "@/lib/use-theme-preference"
import { AccountDialog } from "./account-dialog"
import { ReportDialog } from "./report-dialog"

const themes = ({ light, dark, auto }: Copy["menu"]): Array<{ value: ThemePreference; label: string; icon: React.ReactNode }> => [
  { value: "light", label: light, icon: <Sun aria-hidden /> },
  { value: "dark", label: dark, icon: <Moon aria-hidden /> },
  { value: "system", label: auto, icon: <Monitor aria-hidden /> },
]

/** "Elin Ceder" is EC. Without a name, the first letter of the email. */
export function initials(name: string, email: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] ?? email.trim()).charAt(0)
  return letters.toUpperCase() || "?"
}

const ITEM = "flex h-11 w-full items-center gap-[11px] rounded-md px-2.5 font-medium hover:bg-field disabled:opacity-50 [&_svg]:size-[18px] [&_svg]:text-ink-mute"

export function AccountMenu({ name, email, onSettings, buttonRef }: {
  name: string
  email: string
  /** Missing before setup is finished. */
  onSettings?: () => void
  buttonRef?: Ref<HTMLButtonElement>
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const { menu } = useCopy()
  const [theme, setTheme] = useThemePreference()
  const language = useLanguageChange()
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState(false)
  // Every opening gets a new id and starts afresh; the content stays while it fades out.
  const [dialog, setDialog] = useState<{ kind: "account" | "report"; id: number; open: boolean } | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useImperativeHandle(buttonRef, () => trigger.current!)

  const openDialog = (kind: "account" | "report") => {
    setOpen(false)
    setDialog((d) => ({ kind, id: (d?.id ?? 0) + 1, open: true }))
  }
  const finalFocus = useCallback(() => trigger.current ?? true, [])
  const dialogProps = dialog && {
    open: dialog.open,
    onClose: () => setDialog((d) => d && { ...d, open: false }),
  }

  async function signOut() {
    setLeaving(true)
    setError(false)
    try {
      const result = await authClient.signOut()
      if (result?.error) throw new Error(result.error.message)
      router.push("/sign-in")
      router.refresh()
    } catch {
      setError(true)
      setLeaving(false)
    }
  }

  return (
    <>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          ref={trigger}
          aria-label={menu.account}
          className="grid size-[38px] shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,currentColor_10%,transparent)] text-[13px] font-semibold hover:bg-[color-mix(in_srgb,currentColor_18%,transparent)]"
        >
          {initials(name, email)}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner align="end" sideOffset={8} collisionPadding={16} className="z-30">
            <Popover.Popup
              initialFocus={(how) => how === "keyboard"}
              aria-label={menu.account}
              className="grid w-[300px] max-w-[calc(100vw-32px)] gap-3.5 rounded-banner bg-surface p-[18px] shadow-pop origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-settle outline-none data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0"
            >
              <div className="min-w-0 text-[15px] text-ink-mute">
                {name.trim() && <p className="truncate font-semibold tracking-[-0.02em] text-ink">{name}</p>}
                <p className="truncate">{email}</p>
              </div>
              <div className="grid gap-[7px]">
                <p aria-hidden className="text-[15px] font-medium">{menu.appearance}</p>
                <Segmented label={menu.appearance} value={theme} options={themes(menu)} onChange={setTheme} />
              </div>
              <div className="grid gap-[7px]">
                <p aria-hidden className="text-[15px] font-medium">{menu.language}</p>
                <Segmented label={menu.language} value={language.language} options={LANGUAGES} onChange={language.change} />
                {language.failed && <InlineError>{menu.languageFailed}</InlineError>}
              </div>
              {error && <InlineError>{menu.signOutFailed}</InlineError>}
              <div className="-mx-2 -mb-2 grid">
                {onSettings && (
                  <button
                    type="button"
                    className={ITEM}
                    onClick={() => {
                      setOpen(false)
                      onSettings()
                    }}
                  >
                    <SlidersHorizontal aria-hidden />
                    {menu.settings}
                  </button>
                )}
                <button type="button" className={ITEM} onClick={() => openDialog("account")}>
                  <UserRound aria-hidden />
                  {menu.account}
                </button>
                <button type="button" className={ITEM} onClick={() => openDialog("report")}>
                  <MessageSquareWarning aria-hidden />
                  {menu.report}
                </button>
                <button type="button" className={ITEM} disabled={leaving} aria-busy={leaving || undefined} onClick={signOut}>
                  {leaving ? <Spinner /> : <LogOut aria-hidden />}
                  {menu.signOut}
                </button>
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      {dialog?.kind === "account" && dialogProps && <AccountDialog key={dialog.id} {...dialogProps} finalFocus={finalFocus} />}
      {dialog?.kind === "report" && dialogProps && <ReportDialog key={dialog.id} {...dialogProps} finalFocus={finalFocus} />}
    </>
  )
}
