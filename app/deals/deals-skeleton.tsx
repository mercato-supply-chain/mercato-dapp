import { Skeleton } from '@/components/ui/skeleton'

/** Placeholder for the four-figure summary strip while the metadata streams in.
 *  Mirrors the `<dl>` grid and line heights so the real figures do not shift the page. */
export function DealsSummarySkeleton() {
  return (
    <div
      className="mb-8 grid grid-cols-2 gap-x-8 gap-y-4 border-y border-border py-4 sm:grid-cols-4"
      aria-hidden
    >
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i}>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="mt-1 h-7 w-16 sm:h-8" />
        </div>
      ))}
    </div>
  )
}

/** Status pills plus the search / category / sort row. Only needed by the
 *  route-level loading state; on the page itself the real filter bar renders immediately. */
export function DealsFiltersSkeleton() {
  return (
    <div className="mb-6 space-y-4" aria-hidden>
      <div className="flex flex-wrap gap-1 border-b border-border pb-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-7 w-24" />
        ))}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Skeleton className="h-10 w-full sm:max-w-sm" />
        <Skeleton className="h-10 w-full sm:w-[180px]" />
        <Skeleton className="h-10 w-full sm:w-[180px]" />
      </div>
    </div>
  )
}

/** Row placeholders for the invoice list, sized like a collapsed deal card. */
export function DealsListSkeleton() {
  return (
    <div className="border-t border-border" aria-busy="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-24 animate-pulse border-b border-border bg-muted/20" />
      ))}
    </div>
  )
}

/** Result count line plus the list rows, shown until the first page of cards arrives. */
export function DealsResultsSkeleton() {
  return (
    <>
      <Skeleton className="mb-4 h-5 w-24" />
      <DealsListSkeleton />
    </>
  )
}
