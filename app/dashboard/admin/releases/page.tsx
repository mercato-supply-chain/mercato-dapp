import { AdminQueueFilters } from '@/components/dashboard/admin/admin-queue-filters'
import { redirect } from 'next/navigation'
import { AdminQueuePagination } from '@/components/dashboard/admin/admin-queue-pagination'
import { normalizeQueuePage, queuePageHref } from '@/lib/admin/queue-pagination'
import { CheckCircle2 } from 'lucide-react'
import { getAdminQueueData } from '@/lib/admin/get-admin-queue-data'
import { requireAdminProfile } from '@/lib/admin/require-admin'
import { formatUsdcAmount } from '@/lib/i18n/format'
import { getServerDictionary, getServerLocale, tr } from '@/lib/i18n/server'
import { ReleaseFundsFallback } from '../release-funds-fallback'

export default async function AdminReleasesPage({
  searchParams,
}: {
  searchParams?: Promise<{ company?: string; sort?: string; page?: string }>
}) {
  const { supabase } = await requireAdminProfile()
  const [m, locale] = await Promise.all([getServerDictionary(), getServerLocale()])
  const params = (await searchParams) ?? {}
  const queue = await getAdminQueueData(supabase, {
    queue: 'releases',
    company: params.company ?? null,
    sort: params.sort === 'oldest' ? 'oldest' : 'newest',
    page: params.page,
  })
  const basePath = '/dashboard/admin/releases'

  if (queue.page !== normalizeQueuePage(params.page)) {
    redirect(queuePageHref(basePath, queue.companyFilter, queue.sortOrder, queue.page))
  }

  const items = queue.releaseFallbackItems
  const total = items.reduce((sum, item) => sum + Number(item.milestoneAmount), 0)
  return (
    <div className="space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="market-heading">{m.adminPage.releaseTitle}</h1>
        </div>
        <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">
          {m.adminPage.releaseSubtitle}
        </p>
      </header>

      <AdminQueueFilters
        basePath={basePath}
        companyFilter={queue.companyFilter}
        sortOrder={queue.sortOrder}
        uniquePymes={queue.uniquePymes}
        uniqueSuppliers={queue.uniqueSuppliers}
      />

      {queue.releaseFallbackItems.length === 0 ? (
        <div className="rounded-2xl bg-mist dark:bg-muted px-6 py-12 text-center">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" aria-hidden />
          <p className="font-medium">{tr(m, 'adminPage.releaseEmptyTitle')}</p>
          <p className="mt-1 text-sm text-muted-foreground">{tr(m, 'adminPage.releaseEmptyHint')}</p>
        </div>
      ) : (
        <>
          {queue.total > queue.pageSize && (
            <h2 className="workspace-heading">{m.adminPage.currentPage}</h2>
          )}
          <dl className="workspace-summary sm:grid-cols-[1.5fr_1fr_1fr]">
            {[
              [m.adminOverview.fundsReadyToRelease, formatUsdcAmount(locale, total) + ' USDC'],
              [m.adminTools.deals, new Set(items.map((item) => item.dealId)).size],
              [m.adminTools.milestones, items.length],
            ].map(([label, value]) => (
              <div
                key={label}
                className="max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:justify-between max-sm:gap-2"
              >
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-muted-foreground">{m.adminPage.releaseListHint}</p>
          <ReleaseFundsFallback items={items} />
        </>
      )}
      <AdminQueuePagination queue={queue} basePath={basePath} />
    </div>
  )
}
