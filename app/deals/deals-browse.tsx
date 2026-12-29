'use client'

import { Suspense, use, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DealCard } from '@/components/deal-card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  buildDealsBrowseUrl,
  fetchDealsBrowse,
} from '@/lib/deals/browse-client'
import {
  dealBrowseCacheKey,
  parseDealsBrowseParams,
  type DealBrowseFilters,
  type DealBrowseSort,
  type DealBrowseStatusFilter,
  type DealsBrowseMeta,
  type DealsBrowsePage,
  type DealsBrowseResponse,
} from '@/lib/deals/browse'
import { cn } from '@/lib/utils'
import { Search, X } from 'lucide-react'
import { useI18n } from '@/lib/i18n/provider'
import type { DealsBrowseMetaResult } from './deals-data'
import { DealsListSkeleton, DealsResultsSkeleton } from './deals-skeleton'
import { DealsCategoryOptions, DealsPillCount, DealsSummary } from './deals-summary'

const STATUS_PILLS: { value: DealBrowseStatusFilter; labelKey: string }[] = [
  { value: 'all', labelKey: 'deals.allDeals' },
  { value: 'open', labelKey: 'deals.openForFunding' },
  { value: 'active', labelKey: 'deals.active' },
  { value: 'completed', labelKey: 'deals.completed' },
]

const SORT_OPTIONS: { value: DealBrowseSort; labelKey: string }[] = [
  { value: 'newest', labelKey: 'deals.newest' },
  { value: 'highest_yield', labelKey: 'deals.highestApr' },
  { value: 'highest_amount', labelKey: 'deals.highestAmount' },
  { value: 'shortest_term', labelKey: 'deals.shortestTerm' },
]

export interface DealsBrowseProps {
  /**
   * First page for the URL filters, started on the server. It is read under a
   * Suspense boundary so the cards are still part of the streamed HTML.
   */
  initialPage: Promise<DealsBrowsePage>
  /** Summary + categories, streamed on their own so they never gate the cards. */
  meta: Promise<DealsBrowseMetaResult>
  initialFilters: DealBrowseFilters
}

interface DealsResultsProps {
  /** Latest client refetch. When present the streamed first page is ignored. */
  clientPage: DealsBrowsePage | null
  initialPage: Promise<DealsBrowsePage>
  isLoading: boolean
  hasActiveFilters: boolean
  onLoadMore: (currentPage: number) => void
  onClearAll: () => void
}

function DealsResults({
  clientPage,
  initialPage,
  isLoading,
  hasActiveFilters,
  onLoadMore,
  onClearAll,
}: DealsResultsProps) {
  const { t } = useI18n()
  // Reading the streamed page here (rather than in the island) keeps the
  // filter bar interactive while the first cards are still on their way.
  const { deals, page, hasMore, matchCount } = clientPage ?? use(initialPage)

  return (
    <>
      {/* Result count — polite live region announces the new total after each
          settled filter/sort change, not on every keystroke. */}
      <p
        className="mb-4 text-sm text-muted-foreground"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {isLoading && deals.length === 0
          ? t('deals.loadingDeals')
          : `${matchCount} ${
              matchCount === 1 ? t('deals.dealCountOne') : t('deals.dealCountOther')
            }`}
      </p>

      {/* Invoice list */}
      {isLoading && deals.length === 0 ? (
        <DealsListSkeleton />
      ) : deals.length > 0 ? (
        <>
          <div aria-busy={isLoading} style={{ contain: 'content' }}>
            {deals.map((deal, index) => (
              <DealCard key={deal.id} deal={deal} listIndex={index} />
            ))}
          </div>
          {hasMore ? (
            <div className="mt-8 flex justify-center">
              <Button
                variant="outline"
                onClick={() => onLoadMore(page)}
                disabled={isLoading}
              >
                {isLoading ? t('deals.loadingDeals') : t('deals.loadMore')}
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="border-y border-border py-16 text-center">
          <p className="mb-1 text-base font-semibold">{t('deals.noDeals')}</p>
          <p className="mx-auto mb-5 max-w-xs text-sm text-muted-foreground">
            {hasActiveFilters
              ? t('deals.noDealsFiltered')
              : t('deals.noDealsEmpty')}
          </p>
          {hasActiveFilters && (
            <Button variant="outline" onClick={onClearAll}>
              {t('common.clearFilters')}
            </Button>
          )}
        </div>
      )}
    </>
  )
}

export function DealsBrowse({
  initialPage,
  meta,
  initialFilters,
}: DealsBrowseProps) {
  const { t } = useI18n()

  const [searchQuery, setSearchQuery] = useState(initialFilters.q)
  const [debouncedQuery, setDebouncedQuery] = useState(initialFilters.q)
  const [statusFilter, setStatusFilter] = useState<DealBrowseStatusFilter>(
    initialFilters.status,
  )
  const [categoryFilter, setCategoryFilter] = useState<string>(
    initialFilters.category ?? 'all',
  )
  const [sortBy, setSortBy] = useState<DealBrowseSort>(initialFilters.sort)

  // Both stay null until the first interactive refetch; until then the
  // streamed server reads are rendered.
  const [clientPage, setClientPage] = useState<DealsBrowsePage | null>(null)
  const [clientMeta, setClientMeta] = useState<DealsBrowseMeta | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const requestIdRef = useRef(0)

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 300)
    return () => clearTimeout(id)
  }, [searchQuery])

  const filters = useMemo<DealBrowseFilters>(
    () => ({
      status: statusFilter,
      category: categoryFilter === 'all' ? null : categoryFilter,
      q: debouncedQuery,
      sort: sortBy,
      page: 1,
    }),
    [statusFilter, categoryFilter, debouncedQuery, sortBy],
  )

  const request = useCallback(async (next: DealBrowseFilters, append: boolean) => {
    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId
    setIsLoading(true)
    try {
      const payload: DealsBrowseResponse = await fetchDealsBrowse.fetch(next)
      // "Load more" before any refetch extends the streamed first page. The
      // promise never rejects and is already settled once its cards are shown.
      const streamedPage = append ? await initialPage : null
      if (requestId !== requestIdRef.current) return
      setClientPage((prev) => {
        const base = prev ?? streamedPage
        return {
          deals: append && base ? [...base.deals, ...payload.deals] : payload.deals,
          page: payload.page,
          hasMore: payload.hasMore,
          matchCount: payload.matchCount,
        }
      })
      if (payload.summary) setClientMeta({ summary: payload.summary, categories: payload.categories })
    } catch (error) {
      console.error('Error fetching deals:', error)
      if (requestId === requestIdRef.current && !append) {
        setClientPage({ deals: [], page: next.page, hasMore: false, matchCount: 0 })
      }
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false)
    }
  }, [initialPage])

  // The server already rendered the filters in `initialFilters`, so the first
  // effect run is skipped and only interactive changes sync the URL and refetch.
  const filtersKey = dealBrowseCacheKey(filters)
  const lastFiltersKeyRef = useRef(filtersKey)

  useEffect(() => {
    if (lastFiltersKeyRef.current === filtersKey) return
    lastFiltersKeyRef.current = filtersKey
    if (typeof window !== 'undefined') {
      const nextUrl = buildDealsBrowseUrl(
        window.location.pathname,
        window.location.search,
        filters,
      )
      window.history.replaceState(window.history.state, '', nextUrl)
    }
    void request(filters, false)
  }, [filters, filtersKey, request])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handlePopState = () => {
      const params = Object.fromEntries(
        new URLSearchParams(window.location.search).entries(),
      )
      const parsed = parseDealsBrowseParams(params)
      setStatusFilter(parsed.status)
      setCategoryFilter(parsed.category ?? 'all')
      setSearchQuery(parsed.q)
      setDebouncedQuery(parsed.q)
      setSortBy(parsed.sort)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const handleLoadMore = useCallback((currentPage: number) => {
    if (isLoading) return
    void request({ ...filters, page: currentPage + 1 }, true)
  }, [filters, isLoading, request])

  const hasActiveFilters =
    statusFilter !== 'all' || categoryFilter !== 'all' || searchQuery !== ''

  const handleClearAll = () => {
    setStatusFilter('all')
    setCategoryFilter('all')
    setSearchQuery('')
  }

  return (
    <>
      <DealsSummary clientMeta={clientMeta} metaPromise={meta} />

      {/* Filters */}
      <div className="mb-6 space-y-4">
        {/* Status quick-filters — single focus/active treatment */}
        <div
          className="grid grid-cols-2 gap-1 sm:flex sm:flex-wrap sm:gap-3"
          role="group"
          aria-label={t('deals.filterStatusAria')}
        >
          {STATUS_PILLS.map((pill) => {
            const isSelected = statusFilter === pill.value
            return (
              <button
                key={pill.value}
                type="button"
                onClick={() => setStatusFilter(pill.value)}
                aria-pressed={isSelected}
                className={cn(
                  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-3 py-2 text-center text-sm transition-colors sm:px-5',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  isSelected
                    ? 'bg-evergreen font-medium text-white'
                    : 'bg-muted/60 font-medium hover:bg-muted',
                )}
              >
                <span>{t(pill.labelKey)}</span>
                {pill.value !== 'all' && (
                  <DealsPillCount
                    status={pill.value}
                    selected={isSelected}
                    clientMeta={clientMeta}
                    metaPromise={meta}
                  />
                )}
              </button>
            )
          })}
        </div>

        {/* Search, category, sort */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search size={18} aria-hidden className="pointer-events-none absolute left-4 top-3.5 text-muted-foreground" />
            <Input className="h-12 rounded-xl pl-11"
              type="search"
              placeholder={t('deals.searchPlaceholder')}
              aria-label={t('deals.searchAria')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger
              className="h-12 w-full rounded-xl md:w-[195px]"
              aria-label={t('deals.filterCategoryAria')}
            >
              <SelectValue placeholder={t('common.category')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('deals.allCategories')}</SelectItem>
              <DealsCategoryOptions
                selected={categoryFilter === 'all' ? null : categoryFilter}
                clientMeta={clientMeta}
                metaPromise={meta}
              />
            </SelectContent>
          </Select>

          <Select
            value={sortBy}
            onValueChange={(v) => setSortBy(v as DealBrowseSort)}
          >
            <SelectTrigger
              className="h-12 w-full rounded-xl md:w-[195px]"
              aria-label={t('deals.filterSortAria')}
            >
              <SelectValue placeholder={t('deals.sortBy')} />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Active filter chips */}
      {hasActiveFilters && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {t('common.filters')}
          </span>
          {statusFilter !== 'all' && (
            <span className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs">
              {t(
                STATUS_PILLS.find((p) => p.value === statusFilter)
                  ?.labelKey ?? 'deals.allDeals',
              )}
              <button
                type="button"
                aria-label={t('deals.removeStatus')}
                onClick={() => setStatusFilter('all')}
                className="ml-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            </span>
          )}
          {categoryFilter !== 'all' && (
            <span className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs capitalize">
              {categoryFilter}
              <button
                type="button"
                aria-label={t('deals.removeCategory')}
                onClick={() => setCategoryFilter('all')}
                className="ml-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            </span>
          )}
          {searchQuery && (
            <span className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs">
              &ldquo;{searchQuery}&rdquo;
              <button
                type="button"
                aria-label={t('deals.clearSearch')}
                onClick={() => setSearchQuery('')}
                className="ml-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={handleClearAll}
          >
            {t('common.clearAll')}
          </Button>
        </div>
      )}

      <Suspense fallback={<DealsResultsSkeleton />}>
        <DealsResults
          clientPage={clientPage}
          initialPage={initialPage}
          isLoading={isLoading}
          hasActiveFilters={hasActiveFilters}
          onLoadMore={handleLoadMore}
          onClearAll={handleClearAll}
        />
      </Suspense>
    </>
  )
}
