import Link from 'next/link'
import { Button } from '@/components/ui/button'
import type { AdminQueueData } from '@/lib/admin/types'
import { queuePageHref } from '@/lib/admin/queue-pagination'
import { getServerDictionary, tr } from '@/lib/i18n/server'

export async function AdminQueuePagination({ queue, basePath }: {
  queue: AdminQueueData
  basePath: string
}) {
  const m = await getServerDictionary()
  const pages = Math.max(1, Math.ceil(queue.total / queue.pageSize))
  const href = (page: number) => queuePageHref(basePath, queue.companyFilter, queue.sortOrder, page)
  return (
    <nav aria-label={tr(m, 'adminPage.queuePagination')} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
      <p className="text-sm text-muted-foreground">
        {tr(m, 'adminPage.queuePage', { page: queue.page, pages, total: queue.total })}
      </p>
      <div className="flex flex-wrap gap-2">
        {queue.page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={href(queue.page - 1)}>{tr(m, 'adminPage.queuePrevious')}</Link>
          </Button>
        ) : (
          <Button disabled variant="outline" size="sm">{tr(m, 'adminPage.queuePrevious')}</Button>
        )}
        {queue.page < pages ? (
          <Button asChild variant="outline" size="sm">
            <Link href={href(queue.page + 1)}>{tr(m, 'adminPage.queueNext')}</Link>
          </Button>
        ) : (
          <Button disabled variant="outline" size="sm">{tr(m, 'adminPage.queueNext')}</Button>
        )}
      </div>
    </nav>
  )
}
