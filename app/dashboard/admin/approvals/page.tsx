import { redirect } from 'next/navigation'
import { AdminQueuePagination } from '@/components/dashboard/admin/admin-queue-pagination'
import { normalizeQueuePage, queuePageHref } from '@/lib/admin/queue-pagination'
import { AdminApprovalsEmpty, AdminQueueFilters } from '@/components/dashboard/admin/admin-queue-filters'
import { getAdminQueueData } from '@/lib/admin/get-admin-queue-data'
import { requireAdminProfile } from '@/lib/admin/require-admin'
import { getServerDictionary } from '@/lib/i18n/server'
import { AdminEscrowsProvider } from '../admin-escrows-provider'

type SearchParams = Promise<{ company?: string; sort?: string; page?: string }>

export default async function AdminApprovalsPage({ searchParams }: { searchParams?: SearchParams }) {
  const { supabase } = await requireAdminProfile()
  const m = await getServerDictionary()
  const params = (await searchParams) ?? {}
  const sortOrder = params.sort === 'oldest' ? 'oldest' : 'newest'

  const queue = await getAdminQueueData(supabase, {
    queue: 'approvals',
    page: params.page,
    company: params.company ?? null,
    sort: sortOrder,
  })

  const basePath = '/dashboard/admin/approvals'

  if (queue.page !== normalizeQueuePage(params.page)) {
    redirect(queuePageHref(basePath, queue.companyFilter, queue.sortOrder, queue.page))
  }

  return (
    <div className="space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="market-heading">{m.adminPage.title}</h1>
        </div>
        <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">{m.adminPage.subtitle}</p>
      </header>

      <AdminQueueFilters
        basePath={basePath}
        companyFilter={queue.companyFilter}
        sortOrder={queue.sortOrder}
        uniquePymes={queue.uniquePymes}
        uniqueSuppliers={queue.uniqueSuppliers}
      />

      {queue.emptyState ? (
        <AdminApprovalsEmpty emptyState />
      ) : (
        <AdminEscrowsProvider
          items={queue.items}
          createEscrowItems={queue.createEscrowItems}
          releaseFallbackItems={queue.releaseFallbackItems}
        />
      )}
      <AdminQueuePagination queue={queue} basePath={basePath} />
    </div>
  )
}
