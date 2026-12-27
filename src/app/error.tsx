"use client"

import { ProblemPage } from "@/components/problem-page"
import { Button } from "@/components/ui/button"
import { useCopy } from "@/lib/copy/provider"
import { useReportError } from "@/lib/monitoring/use-report-error"

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useReportError(error)
  const { problem, tryAgain } = useCopy()
  return (
    <ProblemPage word={problem.word} title={problem.title} text={problem.text}>
      <Button onClick={() => window.location.reload()}>{tryAgain}</Button>
    </ProblemPage>
  )
}
