import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { AdminOverviewSummary } from '@/lib/admin/types'
import type { Locale } from '@/lib/i18n/config'
import type { Messages } from '@/lib/i18n/dictionaries'
import { formatMoney, formatUsdcAmount } from '@/lib/i18n/format'
import { tr } from '@/lib/i18n/server'

type AdminOverviewSummaryProps = {
  summary: AdminOverviewSummary
  messages: Messages
  locale: Locale
}

export function AdminOverviewSummaryGrid({ summary, messages, locale }: AdminOverviewSummaryProps) {
  const m = messages.adminOverview
  const metrics = [
    { label: m.openTasks, value: summary.openTasks, href: '#tasks' },
    {
      label: m.escrowsToCreate,
      value: summary.escrowsToCreate,
      href: '/dashboard/admin/approvals#setup',
    },
    {
      label: m.awaitingApproval,
      value: summary.milestonesAwaitingApproval,
      href: '/dashboard/admin/approvals#milestones',
    },
    {
      label: m.fundsReadyToRelease,
      value: formatUsdcAmount(locale, summary.fundsReadyToRelease) + ' USDC',
      hint: tr(messages, 'adminOverview.fundsReadyToReleaseHint', { count: summary.releaseQueueCount }),
      href: '/dashboard/admin/releases',
    },
  ]
  return (
    <section
      aria-label={m.summaryLabel}
      className="grid gap-y-5 rounded-2xl bg-mist p-5 dark:bg-muted sm:grid-cols-2 xl:grid-cols-[.75fr_1fr_1.1fr_1.3fr] xl:p-7"
    >
      {metrics.map(({ label, value, href, hint }) => (
        <Link
          key={href}
          href={href}
          className="group min-w-0 outline-offset-4 max-sm:flex max-sm:flex-wrap max-sm:items-baseline max-sm:justify-between max-sm:gap-x-3 sm:px-5 sm:even:border-l xl:border-l xl:first:border-0 xl:first:pl-0 xl:last:pr-0"
        >
          <div className="flex items-center justify-between gap-1 text-sm font-medium text-muted-foreground group-hover:text-primary">
            {label}
            <ArrowUpRight className="size-4 shrink-0 text-primary" />
          </div>
          <p
            className={`break-words font-semibold tracking-tight text-pine tabular-nums dark:text-foreground sm:mt-2 ${hint ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'}`}
          >
            {value}
          </p>
          {hint && <p className="mt-1 w-full text-xs text-muted-foreground">{hint}</p>}
        </Link>
      ))}
    </section>
  )
}

export function AdminPlatformTotals({ summary, messages, locale }: AdminOverviewSummaryProps) {
  const m = messages.adminOverview
  const rows = [
    {
      label: m.activeVolume,
      value: formatMoney(locale, summary.activeVolume),
      href: '/dashboard/admin/analytics#deals',
    },
    { label: m.activeDeals, value: summary.activeDeals, href: '/dashboard/deals' },
    { label: m.pendingVerifications, value: summary.pendingVerifications, href: '#tasks' },
    {
      label: m.incompleteOnboardings,
      value: summary.incompleteOnboardings,
      href: '/dashboard/admin/users?onboarding=incomplete',
    },
  ]
  return (
    <section className="min-w-0 rounded-2xl border bg-card p-5">
      <h2 className="mb-3 text-lg font-semibold tracking-tight">
        {messages.adminDashboard.sectionCommunity}
      </h2>
      <dl className="divide-y">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm last:pb-0"
          >
            <dt>
              <Link href={row.href} className="text-muted-foreground hover:text-primary hover:underline">
                {row.label}
              </Link>
            </dt>
            <dd className="font-semibold tabular-nums">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
