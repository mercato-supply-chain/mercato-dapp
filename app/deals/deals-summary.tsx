'use client'

import { Suspense, use } from 'react'
import { SelectItem } from '@/components/ui/select'
import type {
  DealBrowseStatusFilter,
  DealsBrowseMeta,
  DealsBrowseSummary,
} from '@/lib/deals/browse'
import { formatCurrency } from '@/lib/format'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils'
import type { DealsBrowseMetaResult } from './deals-data'
import { DealsSummarySkeleton } from './deals-skeleton'

export interface DealsMetaSource {
  /** Summary + categories from the latest client refetch. Always wins over the streamed read. */
  clientMeta: DealsBrowseMeta | null
  /** Server read started by the page; only consulted until a client refetch lands. */
  metaPromise: Promise<DealsBrowseMetaResult>
}

/**
 * Resolve the metadata for a slot. Once the island has refetched, the client
 * copy is used and the (possibly still pending) server promise is never read,
 * so a late summary can't overwrite newer data.
 */
function useDealsMeta({ clientMeta, metaPromise }: DealsMetaSource): DealsBrowseMetaResult {
  if (clientMeta) return { ok: true, meta: clientMeta }
  return use(metaPromise)
}

function formatCompact(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`
  if (v >= 10_000) return `$${Math.round(v / 1_000)}K`
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`
  return formatCurrency(v)
}

function summaryCount(summary: DealsBrowseSummary, status: DealBrowseStatusFilter): number {
  switch (status) {
    case 'open':
      return summary.open
    case 'expired':
      return summary.expired
    case 'active':
      return summary.active
    case 'completed':
      return summary.completed
    default:
      return 0
  }
}

function DealsSummaryStrip(source: DealsMetaSource) {
  const { t } = useI18n()
  const result = useDealsMeta(source)

  if (!result.ok) {
    return (
      <p className="mb-8 border-y border-border py-4 text-sm text-muted-foreground" role="status">
        {t('deals.summaryUnavailable')}
      </p>
    )
  }

  const { summary } = result.meta
  const figures = [
    { labelKey: 'deals.totalDeals', value: String(summary.total) },
    { labelKey: 'deals.openForFunding', value: String(summary.open) },
    { labelKey: 'deals.active', value: String(summary.active) },
    { labelKey: 'deals.totalValue', value: formatCompact(summary.totalValue) },
  ]

  return (
    <dl className="mb-8 grid grid-cols-2 gap-5 rounded-2xl bg-mist p-5 dark:bg-muted sm:grid-cols-4 sm:p-7">
      {figures.map((figure) => (
        <div key={figure.labelKey} className="flex flex-col justify-between sm:border-l sm:pl-6 sm:first:border-0 sm:first:pl-0">
          <dt className="text-sm text-muted-foreground">{t(figure.labelKey)}</dt>
          <dd className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-pine dark:text-white sm:text-3xl">
            {figure.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Summary figures — uniform ledger strip, streamed independently of the cards. */
export function DealsSummary(props: DealsMetaSource) {
  return (
    <Suspense fallback={<DealsSummarySkeleton />}>
      <DealsSummaryStrip {...props} />
    </Suspense>
  )
}

interface DealsPillCountProps extends DealsMetaSource {
  status: DealBrowseStatusFilter
  selected: boolean
}

function ResolvedPillCount({ status, selected, ...source }: DealsPillCountProps) {
  const result = useDealsMeta(source)
  // Without metadata the pill keeps its label and simply drops the count.
  if (!result.ok) return null
  return (
    <span
      className={cn(
        'text-xs tabular-nums',
        selected ? 'text-white' : 'text-muted-foreground',
      )}
    >
      {summaryCount(result.meta.summary, status)}
    </span>
  )
}

/** Count badge for a status pill; the pill itself stays clickable while it loads. */
export function DealsPillCount(props: DealsPillCountProps) {
  return (
    <Suspense
      fallback={<span className="inline-block h-3 w-4 animate-pulse rounded bg-muted" aria-hidden />}
    >
      <ResolvedPillCount {...props} />
    </Suspense>
  )
}

interface CategoryItemsProps {
  categories: string[]
  /** Currently selected category, or `null` for "all". */
  selected: string | null
}

function CategoryItems({ categories, selected }: CategoryItemsProps) {
  // A category from the URL stays selectable (and labelled in the trigger)
  // before the option list arrives, or if it is missing from that list.
  const options =
    selected && !categories.includes(selected) ? [selected, ...categories] : categories
  return (
    <>
      {options.map((category) => (
        <SelectItem key={category} value={category} className="capitalize">
          {category}
        </SelectItem>
      ))}
    </>
  )
}

function ResolvedCategoryItems({
  selected,
  ...source
}: DealsMetaSource & { selected: string | null }) {
  const result = useDealsMeta(source)
  return <CategoryItems categories={result.ok ? result.meta.categories : []} selected={selected} />
}

/** Category `SelectItem`s. Falls back to the selected category alone until metadata resolves. */
export function DealsCategoryOptions(props: DealsMetaSource & { selected: string | null }) {
  return (
    <Suspense fallback={<CategoryItems categories={[]} selected={props.selected} />}>
      <ResolvedCategoryItems {...props} />
    </Suspense>
  )
}
