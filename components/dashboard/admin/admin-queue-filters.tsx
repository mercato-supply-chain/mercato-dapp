import Link from 'next/link'
import { AdminQueueSelect } from './admin-queue-select'
import { CheckCircle2 } from 'lucide-react'
import { getServerDictionary } from '@/lib/i18n/server'

type AdminQueueFiltersProps = {
  basePath: string
  companyFilter: string | null
  sortOrder: 'newest' | 'oldest'
  uniquePymes: { id: string; name: string }[]
  uniqueSuppliers: { id: string; name: string }[]
}

export async function AdminQueueFilters({
  basePath,
  companyFilter,
  sortOrder,
  uniquePymes,
  uniqueSuppliers,
}: AdminQueueFiltersProps) {
  const { adminPage: m, adminTools } = await getServerDictionary()
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-[1_1_14rem] space-y-1.5 text-sm font-medium">
        <span>{m.filterCompany}</span>
        <AdminQueueSelect
          basePath={basePath}
          className="block h-11 w-full rounded-xl border bg-card px-3 font-normal"
          value={companyFilter ?? ''}
          name="company"
          sort={sortOrder}
        >
          <option value="">{m.filterAll}</option>
          {companyFilter &&
            !uniquePymes.some(({ id }) => 'pyme:' + id === companyFilter) &&
            !uniqueSuppliers.some(({ id }) => 'supplier:' + id === companyFilter) && (
              <option value={companyFilter}>{companyFilter}</option>
            )}
          {[
            { key: 'pyme', label: adminTools.buyer, options: uniquePymes },
            { key: 'supplier', label: adminTools.supplier, options: uniqueSuppliers },
          ].map((group) => (
            <optgroup key={group.key} label={group.label}>
              {group.options.map((option) => (
                <option key={option.id} value={group.key + ':' + option.id}>
                  {group.label} · {option.name}
                </option>
              ))}
            </optgroup>
          ))}
        </AdminQueueSelect>
      </label>
      <label className="min-w-0 flex-[1_1_10rem] space-y-1.5 text-sm font-medium sm:max-w-56">
        <span>{m.sortLabel}</span>
        <AdminQueueSelect
          basePath={basePath}
          className="block h-11 w-full rounded-xl border bg-card px-3 font-normal"
          value={sortOrder}
          name="sort"
          company={companyFilter}
        >
          <option value="newest">{m.newestFirst}</option>
          <option value="oldest">{m.oldestFirst}</option>
        </AdminQueueSelect>
      </label>
      {companyFilter && (
        <Link
          className="h-11 text-sm font-medium text-primary hover:underline"
          href={basePath + '?sort=' + sortOrder}
          scroll={false}
        >
          {adminTools.clear}
        </Link>
      )}
    </div>
  )
}

export async function AdminApprovalsEmpty({ emptyState }: { emptyState: boolean }) {
  const { adminPage: m } = await getServerDictionary()
  if (!emptyState) return null
  return (
    <div className="rounded-2xl bg-mist px-6 py-12 text-center dark:bg-muted">
      <CheckCircle2 className="mx-auto mb-3 size-8 text-primary" />
      <p className="font-semibold">{m.pendingTitle}</p>
      <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">{m.pendingEmptyDescription}</p>
    </div>
  )
}
