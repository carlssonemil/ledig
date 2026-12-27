import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Texts belong in src/lib/copy, in both languages. The legal pages have a file per language.
    files: ["src/**/*.tsx"],
    ignores: ["src/**/*.test.tsx", "src/app/(public)/**", "src/app/opengraph-image.tsx"],
    rules: { "react/jsx-no-literals": ["error", { ignoreProps: true, noStrings: false, allowedStrings: ["Ledig", "Emil Carlsson", "GitHub", "©", "−", "+", ",", "."] }] },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "node_modules/**"]),
])
