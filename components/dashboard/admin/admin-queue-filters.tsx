'use client'

import { useRouter } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { useI18n } from '@/lib/i18n/provider'

type AdminQueueFiltersProps = {
  basePath: string
  companyFilter: string | null
  sortOrder: 'newest' | 'oldest'
  uniquePymes: { id: string; name: string }[]
  uniqueSuppliers: { id: string; name: string }[]
  hasFilters: boolean
}

export function AdminQueueFilters({
  basePath,
  companyFilter,
  sortOrder,
  uniquePymes,
  uniqueSuppliers,
  hasFilters,
}: AdminQueueFiltersProps) {
  const {
    messages: { adminPage: m, adminTools },
  } = useI18n()
  const router = useRouter()
  function apply(company: string | null, sort: string) {
    const params = new URLSearchParams({ sort })
    if (company) params.set('company', company)
    router.push(basePath + '?' + params.toString(), { scroll: false })
  }
  if (!hasFilters && !companyFilter) return null

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-[1_1_14rem] space-y-1.5 text-sm font-medium">
        <span>{m.filterCompany}</span>
        <select
          className="block h-11 w-full rounded-xl border bg-card px-3 font-normal"
          value={companyFilter ?? ''}
          onChange={(e) => apply(e.target.value, sortOrder)}
        >
          <option value="">{m.filterAll}</option>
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
        </select>
      </label>
      <label className="min-w-0 flex-[1_1_10rem] space-y-1.5 text-sm font-medium sm:max-w-56">
        <span>{m.sortLabel}</span>
        <select
          className="block h-11 w-full rounded-xl border bg-card px-3 font-normal"
          value={sortOrder}
          onChange={(e) => apply(companyFilter, e.target.value)}
        >
          <option value="newest">{m.newestFirst}</option>
          <option value="oldest">{m.oldestFirst}</option>
        </select>
      </label>
      {companyFilter && (
        <button
          className="h-11 text-sm font-medium text-primary hover:underline"
          onClick={() => apply(null, sortOrder)}
        >
          {adminTools.clear}
        </button>
      )}
    </div>
  )
}

export function AdminApprovalsEmpty({ emptyState }: { emptyState: boolean }) {
  const {
    messages: { adminPage: m },
  } = useI18n()
  if (!emptyState) return null
  return (
    <div className="rounded-2xl bg-mist px-6 py-12 text-center dark:bg-muted">
      <CheckCircle2 className="mx-auto mb-3 size-8 text-primary" />
      <p className="font-semibold">{m.pendingTitle}</p>
      <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">{m.pendingEmptyDescription}</p>
    </div>
  )
}
