export default function Loading() {
  const block = "animate-pulse rounded bg-hairline"
  return (
    <div className="min-h-screen bg-bg">
      <div className="mx-auto max-w-[1536px] px-6 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className={`h-6 w-32 ${block}`} />
          <div className="flex items-center gap-2">
            <div className="h-10 w-36 animate-pulse rounded-pill bg-hairline" />
            <div className="size-8 animate-pulse rounded-full bg-hairline" />
          </div>
        </div>

        <div className="flex flex-col gap-8">
          {/* Summary band */}
          <div className="lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-14 lg:border-b lg:border-hairline lg:pb-8">
            <div>
              <div className={`h-24 w-full ${block}`} />
              <div className={`mt-4 h-2 w-full ${block}`} />
            </div>
            <div className={`hidden h-28 w-full lg:block ${block}`} />
          </div>

          <div className="lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-10">
            {/* Year overview */}
            <div className="hidden lg:block lg:border-r lg:border-hairline lg:pr-8">
              <div className={`mb-4 h-4 w-32 ${block}`} />
              <div className="grid grid-cols-2 gap-3">
                {Array.from({ length: 12 }, (_, i) => (
                  <div key={i} className="h-24 animate-pulse rounded-xl bg-hairline/60" />
                ))}
              </div>
            </div>

            {/* Month */}
            <div>
              <div className={`mb-5 h-16 w-64 ${block}`} />
              <div className="grid grid-cols-7 gap-1 sm:gap-[7px]">
                {Array.from({ length: 35 }, (_, i) => (
                  <div key={i} className="aspect-square animate-pulse rounded-[10px] bg-hairline sm:aspect-auto sm:h-[54px]" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
