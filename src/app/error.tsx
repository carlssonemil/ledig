"use client"

import { ProblemPage } from "@/components/problem-page"
import { Button } from "@/components/ui/button"
import { useReportError } from "@/lib/monitoring/use-report-error"

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useReportError(error)
  return (
    <ProblemPage word="OJ!" title="Sidan kunde inte visas." text="Det du har sparat finns kvar. Kontrollera anslutningen och försök igen.">
      <Button onClick={() => window.location.reload()}>Försök igen</Button>
    </ProblemPage>
  )
}
