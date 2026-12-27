"use client"

import type { ReactNode } from "react"
import { Select } from "@base-ui/react/select"
import { Check, ChevronDown } from "lucide-react"
import { InlineError } from "@/components/ui/inline-error"
import { LANGUAGES, type Language } from "@/lib/copy/language"
import { useCopy } from "@/lib/copy/provider"
import { useLanguageChange } from "@/lib/copy/use-language-change"
import { cn } from "@/lib/utils"

/** Drawn here, because Windows shows the emoji flags as letters. */
const FLAGS: Record<Language, ReactNode> = {
  sv: (
    <>
      <path fill="#006aa7" d="M0 0h20v14H0z" />
      <path stroke="#fecc02" strokeWidth="3" d="M0 7h20M7 0v14" />
    </>
  ),
  en: (
    <>
      <path fill="#012169" d="M0 0h20v14H0z" />
      <path stroke="#fff" strokeWidth="2.8" d="m0 0 20 14M20 0 0 14" />
      <path stroke="#c8102e" strokeWidth="1" d="m0 0 20 14M20 0 0 14" />
      <path stroke="#fff" strokeWidth="4.6" d="M10 0v14M0 7h20" />
      <path stroke="#c8102e" strokeWidth="2.6" d="M10 0v14M0 7h20" />
    </>
  ),
}

const Flag = ({ of }: { of: Language }) => (
  <svg aria-hidden viewBox="0 0 20 14" className="h-3.5 w-5 shrink-0 rounded-[3px] shadow-[0_0_0_1px_var(--hairline)]">{FLAGS[of]}</svg>
)

/** The language, at the bottom of the pages without the account menu. Opens upwards. */
export function LanguageSelect({ align = "end", className }: { align?: "center" | "end"; className?: string }) {
  const { menu } = useCopy()
  const { language, failed, change } = useLanguageChange()
  return (
    <div className={cn("relative", className)}>
      <Select.Root items={LANGUAGES} value={language} onValueChange={(to) => to && change(to)} modal={false}>
        <Select.Trigger aria-label={menu.language} className="-mx-2.5 flex h-11 items-center gap-2 rounded-md px-2.5 whitespace-nowrap hover:bg-field data-popup-open:bg-field">
          <Flag of={language} />
          <Select.Value />
          <ChevronDown aria-hidden className="size-[15px]" />
        </Select.Trigger>
        <Select.Portal>
          {/* Fixed, or the page scrolls the first time it's opened with the keyboard at the very bottom */}
          <Select.Positioner positionMethod="fixed" side="top"align={align} sideOffset={6} collisionPadding={12} alignItemWithTrigger={false} className="z-30">
            <Select.Popup className="min-w-[176px] rounded-lg bg-surface p-1.5 shadow-pop origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-settle outline-none data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0">
              {LANGUAGES.map(({ value, label }) => (
                <Select.Item
                  key={value}
                  value={value}
                  lang={value}
                  className="flex h-11 cursor-pointer items-center gap-[11px] rounded-[10px] px-[11px] font-medium outline-none select-none data-highlighted:bg-field"
                >
                  <Flag of={value} />
                  <Select.ItemText>{label}</Select.ItemText>
                  <Select.ItemIndicator className="ml-auto">
                    <Check aria-hidden className="size-[17px]" />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      {failed && <InlineError className="mt-1">{menu.languageFailed}</InlineError>}
    </div>
  )
}
