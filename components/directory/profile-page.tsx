import type { ReactNode } from 'react'
import { ArrowUpRight, Files } from 'lucide-react'
import Link from 'next/link'
import { Navigation } from '@/components/navigation'
import { VerifiedBadge } from '@/components/verified-badge'
import { dealStatusLabel, tr } from '@/lib/i18n/server'
import type { Messages } from '@/lib/i18n/dictionaries'
import type { Locale } from '@/lib/i18n/config'
import { formatAmount, formatLocalizedDate } from '@/lib/i18n/format'
import type { ProfileDealRow } from '@/lib/profiles/deal-aggregates'
import { cn } from '@/lib/utils'
import { BusinessLocation, BusinessMark, type Business } from './business-identity'
import { DirectoryBack } from './directory-browser'
import type { DirectoryKind } from './directory-page'

type ProfilePageProps = {
  kind: DirectoryKind
  messages: Messages
  name: string
  row: Business
  action?: ReactNode
  extra?: ReactNode
  metrics: [string, ReactNode][]
  children: ReactNode
}

export function ProfilePage({ kind, row, name, messages: m, metrics, extra, action, children }: ProfilePageProps) {
  const back = { suppliers: m.supplierDetail, pymes: m.smbDetail, investors: m.investorDetail }[kind]
  return (
    <div className="flex min-h-screen flex-col">
      <Navigation />
      <main id="main" tabIndex={-1} className="market-wrap finance-workspace py-7 pb-16 [overflow-wrap:anywhere] sm:pt-10">
        <DirectoryBack kind={kind} label={back.backToDirectory} />
        <header className="my-7 flex flex-wrap items-center justify-between gap-5 sm:my-9">
          <div className="min-w-0 flex-[1_1_34rem]">
            <div className="flex flex-wrap items-center gap-4 sm:gap-5">
              <BusinessMark row={row} name={name} large />
              <div className="min-w-0 flex-[1_1_15rem]">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-medium text-primary">
                  {m.dashboard.roles[kind === 'suppliers' ? 'supplier' : kind === 'pymes' ? 'pyme' : 'investor']}
                  {row.verified && <VerifiedBadge variant="badge" label={m.common.verified} tooltip={m.common.verifiedCompanyTooltip} />}
                </div>
                <h1 className="market-heading">{name}</h1>
              </div>
            </div>
            <div className="mt-5 space-y-3">
              <BusinessLocation row={row} messages={m} />
              {row.bio && <p className="max-w-3xl leading-relaxed text-muted-foreground">{row.bio}</p>}
              {extra}
            </div>
          </div>
          {action}
        </header>

        <dl className={cn('workspace-summary mb-9 gap-x-4 sm:gap-x-0',
          metrics.length === 2 ? 'grid-cols-1 sm:grid-cols-[1fr_3fr]' :
          metrics.length === 3 ? 'grid-cols-2 sm:grid-cols-[1fr_1fr_2fr]' :
          metrics.length === 6 ? 'grid-cols-2 sm:grid-cols-3 sm:max-xl:[&>div:nth-child(4)]:border-0 sm:max-xl:[&>div:nth-child(4)]:pl-0 xl:grid-cols-6' :
          'grid-cols-2 sm:grid-cols-3 sm:max-lg:[&>div:nth-child(4)]:border-0 sm:max-lg:[&>div:nth-child(4)]:pl-0 lg:grid-cols-5',
        )}>
          {metrics.map(([label, value], i) => (
            <div key={label} className={cn('flex flex-col justify-between gap-2', metrics.length === 3 && i === 2 && 'max-sm:col-span-2')}>
              <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums leading-tight tracking-tight text-pine dark:text-foreground sm:text-2xl">
                {value ?? '—'}
              </dd>
            </div>
          ))}
        </dl>
        <div className={cn('grid items-start gap-8 xl:gap-12', kind !== 'suppliers' && 'lg:grid-cols-[minmax(0,1fr)_minmax(19rem,33%)]')}>
          {children}
        </div>
      </main>
    </div>
  )
}

const statusStyles: Record<string, string> = {
  seeking_funding: 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  funded: 'bg-mist text-primary dark:bg-primary/10',
  in_progress: 'bg-mist text-primary dark:bg-primary/10',
  completed: 'bg-evergreen text-white',
}

export function ProfileDeals({ title, description, empty, deals, count, messages: m, locale, compact }: {
  title: string
  description: string
  empty: string
  deals: ProfileDealRow[]
  count?: number | null
  messages: Messages
  locale: Locale
  compact?: boolean
}) {
  return (
    <section className={cn('min-w-0', compact && 'rounded-2xl border p-5 sm:p-6')}>
      <h2 className={compact ? 'text-lg font-semibold tracking-tight' : 'workspace-heading'}>{title}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
      {deals.length > 0 ? (
        <ul className="mt-5 divide-y border-y">
          {deals.map((deal) => (
            <li key={deal.id}>
              <Link href={`/deals/${deal.id}`} className={cn(
                'group grid items-center gap-x-4 gap-y-3 py-5 outline-offset-4',
                !compact && 'sm:grid-cols-[1fr_auto_auto]',
              )}>
                <div>
                  <div className="flex items-center gap-2 font-semibold tracking-tight group-hover:text-primary">
                    {deal.product_name || deal.title || m.adminPage.fallbackDeal}
                    <ArrowUpRight size={15} className="shrink-0 text-primary" aria-hidden />
                  </div>
                  {deal.created_at && <p className="mt-1 text-xs text-muted-foreground">
                    {m.dealDetail.labelCreatedShort} {formatLocalizedDate(deal.created_at, locale, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </p>}
                </div>
                <div className={cn('flex flex-wrap items-center justify-between gap-2', !compact && 'sm:contents')}>
                  <span className="text-sm font-medium tabular-nums">{formatAmount(locale, Number(deal.amount))} USDC</span>
                  <span className={cn(!compact && 'sm:min-w-32 sm:text-right')}>
                    <span className={cn('inline-block rounded-full px-2.5 py-1 text-xs font-medium', statusStyles[deal.status] ?? 'bg-muted')}>
                      {dealStatusLabel(m, deal.status)}
                    </span>
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className={cn('mt-5 flex items-center gap-3 text-sm text-muted-foreground', !compact && 'rounded-2xl border border-dashed p-6')}>
          <Files className="size-5 shrink-0 text-primary" aria-hidden />{empty}
        </div>
      )}
      {count != null && count > deals.length && (
        <p className="mt-4 text-sm text-muted-foreground">{tr(m, 'directory.recent', { shown: deals.length, total: count })}</p>
      )}
    </section>
  )
}
