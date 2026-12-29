import { AdminApprovalsEmpty, AdminQueueFilters } from '@/components/dashboard/admin/admin-queue-filters'
import { getAdminQueueData } from '@/lib/admin/get-admin-queue-data'
import { requireAdminProfile } from '@/lib/admin/require-admin'
import { getServerDictionary } from '@/lib/i18n/server'
import { AdminEscrowsProvider } from '../admin-escrows-provider'

type SearchParams = Promise<{ company?: string; sort?: string }> | { company?: string; sort?: string }

async function resolveSearchParams(searchParams?: SearchParams) {
  if (!searchParams) return {}
  if (typeof (searchParams as Promise<unknown>).then === 'function') {
    return (await searchParams) as { company?: string; sort?: string }
  }
  return searchParams as { company?: string; sort?: string }
}

export default async function AdminApprovalsPage({ searchParams }: { searchParams?: SearchParams }) {
  const { supabase } = await requireAdminProfile()
  const m = await getServerDictionary()
  const params = await resolveSearchParams(searchParams)
  const sort = params.sort === 'oldest' ? 'oldest' : 'newest'
  const company = typeof params.company === 'string' ? params.company : null
  const allQueues = getAdminQueueData(supabase)
  const [all, queue] = await Promise.all([
    allQueues,
    company || sort === 'oldest' ? getAdminQueueData(supabase, { company, sort }) : allQueues,
  ])
  const hasFilters = all.uniquePymes.length > 0 || all.uniqueSuppliers.length > 0 || !all.emptyState
  const basePath = '/dashboard/admin/approvals'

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
        uniquePymes={all.uniquePymes}
        uniqueSuppliers={all.uniqueSuppliers}
        hasFilters={hasFilters}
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
    </div>
  )
}
