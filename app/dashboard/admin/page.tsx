import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { AdminOverviewSummaryGrid, AdminPlatformTotals } from '@/components/dashboard/admin/admin-overview-summary'
import { AdminTaskInbox } from '@/components/dashboard/admin/admin-task-inbox'
import { AdminTaskInboxDisputes } from '@/components/dashboard/admin/admin-task-inbox-disputes'
import { AdminVaultHealthCard } from '@/components/dashboard/admin/admin-vault-health-card'
import { getExpiredFundingDeals } from '@/lib/admin/get-expired-funding-deals'
import { getAdminOverview } from '@/lib/admin/get-admin-overview'
import { requireAdminProfile } from '@/lib/admin/require-admin'
import { formatMoney, formatLocalizedDate } from '@/lib/i18n/format'
import { getServerDictionary, getServerLocale, tr } from '@/lib/i18n/server'

export default async function AdminOverviewPage() {
  const { supabase } = await requireAdminProfile()
  const [overview, expiredDeals, m, locale] = await Promise.all([
    getAdminOverview(supabase),
    getExpiredFundingDeals(supabase),
    getServerDictionary(),
    getServerLocale(),
  ])

  return (
    <div className="space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="market-heading">{m.adminOverview.title}</h1>
        </div>
        <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">{m.adminOverview.subtitle}</p>
      </header>

      <AdminOverviewSummaryGrid summary={overview.summary} messages={m} locale={locale} />

      <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <AdminTaskInbox tasks={overview.tasks}>
          <AdminTaskInboxDisputes escrows={overview.escrows} />
        </AdminTaskInbox>
        <aside className="grid min-w-0 items-start gap-5 md:grid-cols-2 xl:grid-cols-1">
          <AdminPlatformTotals summary={overview.summary} messages={m} locale={locale} />
          <AdminVaultHealthCard vaultConfigured={overview.vaultConfigured} />
        </aside>
      </div>

      {expiredDeals.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">
              {tr(m, 'adminOverview.expiredFundingTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y">
            {expiredDeals.map((deal) => (
              <div key={deal.id} className="flex flex-wrap items-center justify-between gap-4 py-3 [overflow-wrap:anywhere]">
                <div>
                  <p className="font-medium">{deal.title || deal.supplier_name || '—'}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatMoney(locale, Number(deal.amount ?? 0))}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {tr(m, 'dealDetail.fundingDeadlineLabel')}{' '}
                    {deal.funding_expires_at
                      ? formatLocalizedDate(deal.funding_expires_at, locale)
                      : '—'}
                  </p>
                  {Number(deal.reopen_count ?? 0) > 0 && (
                    <Badge variant="outline" className="mt-1 text-xs">
                      {tr(m, 'adminOverview.reopenedCount', {
                        count: String(deal.reopen_count ?? 0),
                      })}
                    </Badge>
                  )}
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/dashboard/admin/deals/${deal.id}/reopen`}>
                    {tr(m, 'adminOverview.dealReopen')}
                  </Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
