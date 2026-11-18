// Mirrors the dashboard layout (header, summary, year toolbar + grid + legend, break rail) so nothing shifts when the page arrives.
const BLOCK = "animate-pulse rounded bg-hairline"

// A fixed, non-leap reference year: the skeleton only needs plausible month shapes, never today's date.
const MONTHS = Array.from({ length: 12 }, (_, month) => ({
  offset: (new Date(2027, month, 1).getDay() + 6) % 7,
  days: new Date(2027, month + 1, 0).getDate(),
}))

function MonthSkeleton({ offset, days }: { offset: number; days: number }) {
  return (
    <div>
      <div className={`mb-1 h-[15px] w-16 ${BLOCK}`} />
      <div className="mb-px h-[11px]" />
      <div className="grid grid-cols-[repeat(7,var(--cell-size))] gap-[var(--cell-gap)]">
        {Array.from({ length: offset }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => (
          <span key={i} className="mini-cell animate-pulse !bg-hairline" />
        ))}
      </div>
    </div>
  )
}

export default function Loading() {
  return (
    <div className="min-h-screen bg-bg" aria-busy="true">
      <div className="mx-auto max-w-[1536px] px-6 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className={`h-6 w-28 ${BLOCK}`} />
          <div className="flex items-center gap-1.5">
            <div className="mr-1 h-10 w-36 animate-pulse rounded-pill bg-hairline" />
            <div className="size-9 animate-pulse rounded-full bg-hairline" />
            <div className="size-9 animate-pulse rounded-full bg-hairline" />
          </div>
        </div>

        <div className="flex flex-col gap-8">
          {/* Summary: headline, lede and the year timeline */}
          <div className="border-b border-hairline pb-8">
            <div className={`h-[38px] w-4/5 max-w-[560px] sm:h-[48px] ${BLOCK}`} />
            <div className={`mt-3 h-4 w-full max-w-[420px] ${BLOCK}`} />
            <div className="mt-4 h-16">
              <div className="mt-[26px] h-2.5 animate-pulse rounded-full bg-hairline" />
            </div>
          </div>

          <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[max-content_minmax(240px,1fr)] lg:items-start lg:gap-8">
            <div>
              {/* Toolbar */}
              <div className="mb-3.5 flex items-center justify-between gap-4">
                <div className={`h-3 w-20 ${BLOCK}`} />
                <div className="h-8 w-44 animate-pulse rounded-pill bg-hairline" />
              </div>

              {/* Year grid */}
              <div className="year-grid">
                <div className="-mx-1.5 px-1.5 py-1.5">
                  <div className="grid grid-cols-[repeat(2,max-content)] justify-start gap-x-[22px] gap-y-[18px] sm:grid-cols-[repeat(3,max-content)] md:grid-cols-[repeat(4,max-content)] wide:grid-cols-[repeat(6,max-content)]">
                    {MONTHS.map((m, i) => (
                      <MonthSkeleton key={i} {...m} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Legend */}
              <div className="mt-4 flex gap-x-5 py-1">
                {[56, 64, 48, 60, 56, 40].map((w, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="size-3 animate-pulse rounded-[4px] bg-hairline" />
                    <div className={`h-3 ${BLOCK}`} style={{ width: w }} />
                  </div>
                ))}
              </div>
            </div>

            {/* Break rail */}
            <div className="lg:border-l lg:border-hairline lg:pl-6">
              <div className={`mb-3 h-3 w-24 ${BLOCK}`} />
              <div className="ml-1.5 flex flex-col gap-6 border-l border-hairline pl-6">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-2">
                      <div className={`h-5 w-36 ${BLOCK}`} />
                      <div className={`h-3 w-24 ${BLOCK}`} />
                    </div>
                    <div className={`h-7 w-14 ${BLOCK}`} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
