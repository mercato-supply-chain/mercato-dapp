import Link from 'next/link'
import { ChevronRight, FileCheck, Unlock } from 'lucide-react'
import type { AdminStats } from '@/lib/dashboard/types'
import type { Messages } from '@/lib/i18n/dictionaries'

export function AdminPriorityStrip({ stats, t }: { stats: AdminStats; t: Messages }) {
  const m = t.adminDashboard
  const queues = [
    {
      label: m.sectionQueue,
      count: stats.pendingEscrowApprovals,
      href: '/dashboard/admin/approvals',
      icon: FileCheck,
    },
    {
      label: m.releaseQueueTitle,
      count: stats.releaseQueue,
      href: '/dashboard/admin/releases',
      icon: Unlock,
    },
  ]
  return (
    <section className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="workspace-heading">
          {queues.some((q) => q.count) ? m.priorityTitle : m.allClear}
        </h2>
        <Link href="/dashboard/admin" className="text-sm font-medium text-primary hover:underline">
          {t.adminTools.openWork}
        </Link>
      </div>
      <div className="divide-y border-y">
        {queues.map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="flex items-center gap-3 py-4 text-sm font-medium hover:text-primary"
          >
            <q.icon className="size-5 shrink-0 text-primary" />
            {q.label}
            <span className="ml-auto text-xl font-semibold tabular-nums">{q.count}</span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </section>
  )
}
