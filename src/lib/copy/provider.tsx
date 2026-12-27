"use client"

import { createContext, useContext, type ReactNode } from "react"
import { copyFor, type Language } from "./language"
import { sv } from "./sv"

const CopyContext = createContext(sv)

/** Gives every client component its texts. Only the name of the language can be sent from the server, not the functions. */
export const CopyProvider = ({ language, children }: { language: Language; children: ReactNode }) => (
  <CopyContext value={copyFor(language)}>{children}</CopyContext>
)

export const useCopy = () => useContext(CopyContext)
