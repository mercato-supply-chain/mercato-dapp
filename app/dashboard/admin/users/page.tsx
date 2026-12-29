import { Suspense } from 'react'
import { AdminUsersFilters } from '@/components/dashboard/admin/admin-users-filters'
import { AdminUsersTable } from '@/components/dashboard/admin/admin-users-table'
import { getAdminUsers, parseAdminUsersSearchParams } from '@/lib/admin/get-admin-users'
import { requireAdminProfile } from '@/lib/admin/require-admin'
import { getServerDictionary } from '@/lib/i18n/server'

type SearchParams =
  | Promise<Record<string, string | string[] | undefined>>
  | Record<string, string | string[] | undefined>

async function resolveSearchParams(searchParams?: SearchParams) {
  if (!searchParams) return {}
  if (typeof (searchParams as Promise<unknown>).then === 'function') {
    return (await searchParams) as Record<string, string | string[] | undefined>
  }
  return searchParams as Record<string, string | string[] | undefined>
}

export default async function AdminUsersPage({ searchParams }: { searchParams?: SearchParams }) {
  const { supabase } = await requireAdminProfile()
  const m = await getServerDictionary()
  const params = await resolveSearchParams(searchParams)
  const filters = parseAdminUsersSearchParams(params)
  const result = await getAdminUsers(supabase, filters)

  return (
    <div className="space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="market-heading">{m.adminUsers.title}</h1>
          <span className="rounded-full bg-mist px-3 py-1 text-sm font-semibold tabular-nums text-primary dark:bg-muted">
            {result.total}
          </span>
        </div>
        <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">{m.adminUsers.subtitle}</p>
      </header>

      <Suspense fallback={null}>
        <AdminUsersFilters />
        <AdminUsersTable
          rows={result.rows}
          total={result.total}
          page={result.page}
          pageSize={result.pageSize}
        />
      </Suspense>
    </div>
  )
}
