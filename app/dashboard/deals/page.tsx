import { DashboardSupplierFilter } from '@/components/dashboard/dashboard-supplier-filter'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { DashboardDealsView } from '@/components/dashboard/dashboard-deals-view'
import { getDashboardData } from '@/lib/dashboard/get-dashboard-data'
import { dealStatusLabel, getServerDictionary, getServerLocale } from '@/lib/i18n/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Package,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  Upload,
  ShieldCheck,
} from 'lucide-react'
import { formatAmount, formatLocalizedDate } from '@/lib/i18n/format'

type MilestoneRow = {
  id: string
  title: string
  status: string
  percentage: number
  amount?: number
}

type DealRow = {
  id: string
  title: string
  product_name: string
  status: string
  amount: number
  created_at: string | null
  funded_at: string | null
  escrow_contract_address: string | null
  tracking_id: string | null
  shipped_at: string | null
  delivered_at: string | null
  pyme_id: string
  milestones: MilestoneRow[]
  pyme?: { company_name?: string; full_name?: string; contact_name?: string } | null
  investor?: { company_name?: string; full_name?: string; contact_name?: string } | null
}

type DealsSearchParams = Promise<{ company?: string }> | { company?: string }

export default async function DashboardDealsPage({
  searchParams,
}: {
  searchParams?: DealsSearchParams
}) {
  const supabase = await createClient()
  // Start the dictionary request at route entry so it overlaps auth and the data queries below.
  const dictionaryPromise = getServerDictionary()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // One profile read with exactly the columns the dashboard payload consumes (no `select('*')`).
  const { data: profile } = await supabase
    .from('profiles')
    .select('user_type, full_name, contact_name, company_name')
    .eq('id', user.id)
    .single()

  const params = searchParams
    ? typeof (searchParams as Promise<{ company?: string }>).then === 'function'
      ? await (searchParams as Promise<{ company?: string }>)
      : (searchParams as { company?: string })
    : {}
  const companyFilterId = params.company ?? null

  if (profile?.user_type !== 'supplier') {
    // The dictionary and the dashboard data are independent: load them together instead of
    // awaiting the dictionary first and only then starting the dashboard queries.
    const [t, data] = await Promise.all([
      dictionaryPromise,
      getDashboardData(supabase, user.id, profile, user.email, companyFilterId),
    ])
    return <DashboardDealsView data={data} t={t} />
  }

  // The supplier companies query must resolve before the deals query, so overlap the in-flight
  // dictionary with it rather than awaiting the dictionary on its own.
  const [{ data: supplierCompanies }, m, locale] = await Promise.all([
    supabase
      .from('supplier_companies')
      .select('id, company_name')
      .eq('owner_id', user.id),
    dictionaryPromise,
    getServerLocale(),
  ])
  const companies = supplierCompanies ?? []
  const companyIds = companies.map((c) => c.id)

  const filterByCompany =
    companyFilterId && companyIds.includes(companyFilterId) ? companyFilterId : null

  const query = companyIds.length > 0
    ? supabase
        .from('deals')
        .select(
          `
      id,
      title,
      product_name,
      status,
      amount,
      created_at,
      funded_at,
      escrow_contract_address,
      tracking_id,
      shipped_at,
      delivered_at,
      pyme_id,
      milestones(id, title, status, percentage, amount),
      pyme:profiles!deals_pyme_id_fkey(company_name, full_name, contact_name),
      investor:profiles!deals_investor_id_fkey(company_name, full_name, contact_name)
    `
        )
        .order('created_at', { ascending: false })
    : null

  const { data: deals } = query
    ? filterByCompany
      ? await query.eq('supplier_id', filterByCompany)
      : await query.in('supplier_id', companyIds)
    : { data: null }

  const list = (deals ?? []) as DealRow[]

  return (
    <div className="workspace-page">
        <div className="mb-6">
          <h1 className="market-heading">{m.dashboardNav.deals}</h1>
          <p className="mb-4 mt-3 text-muted-foreground">{m.dashboard.roles.supplierTagline}</p>
          <DashboardSupplierFilter
            basePath="/dashboard/deals"
            companies={companies}
            activeCompanyId={filterByCompany}
            labels={m.dashboard}
          />
        </div>

        {list.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" aria-hidden />
                {m.dashboard.noDealsYet}
              </CardTitle>
              <CardDescription>
                {companies.length ? m.dashboard.noDealsSupplier : m.dashboard.noDealsSupplierOnboard}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline">
                <Link href="/dashboard">
                  {m.nav.dashboard}
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <p className="text-sm text-muted-foreground">
              {m.dashboard.supplierOrders.newest}
              {filterByCompany &&
                ` · ${companies.find((c) => c.id === filterByCompany)?.company_name || m.dashboard.unnamedCompany}`}
            </p>
            {/* Short security note */}
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="flex flex-wrap items-center gap-3 pt-6">
                <ShieldCheck className="h-5 w-5 text-primary" aria-hidden />
                <div>
                  <p className="font-medium">{m.dashboard.supplierOrders.paid}</p>
                  <p className="text-sm text-muted-foreground">
                    {m.dealDetail.deliveryDescription}
                  </p>
                </div>
              </CardContent>
            </Card>

            {list.map((deal) => {
              const title = deal.product_name || deal.title
              const statusLabel = dealStatusLabel(m, deal.status)
              const amount = Number(deal.amount)
              const pymeName =
                deal.pyme?.company_name || deal.pyme?.full_name || deal.pyme?.contact_name || 'PyME'
              const investorName =
                deal.investor?.company_name ||
                deal.investor?.full_name ||
                deal.investor?.contact_name ||
                null
              const isFunded = deal.status === 'funded' || deal.status === 'in_progress'
              const hasEscrow = Boolean(deal.escrow_contract_address)
              const needsShipment = isFunded && !deal.shipped_at
              const shipmentDone = Boolean(deal.shipped_at)
              const deliveryDone = Boolean(deal.delivered_at)

              return (
                <Card key={deal.id}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <CardTitle className="text-lg">{title}</CardTitle>
                        <CardDescription className="mt-1">
                          {m.dealDetail.labelCreatedShort} {deal.created_at ? formatLocalizedDate(deal.created_at, locale) : '—'}
                          {deal.funded_at && ` · ${m.dealDetail.labelFundedShort} ${formatLocalizedDate(deal.funded_at, locale)}`}
                        </CardDescription>
                      </div>
                      <Badge
                        variant={
                          deal.status === 'funded' || deal.status === 'in_progress'
                            ? 'default'
                            : 'secondary'
                        }
                      >
                        {statusLabel}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-muted-foreground">
                        {m.dealDetail.dealInformation}
                      </h3>
                      <div className="workspace-summary grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="space-y-1 [overflow-wrap:anywhere]">
                          <p className="text-xs font-medium text-muted-foreground">{m.common.amount}</p>
                          <p className="font-semibold tabular-nums">
                            {formatAmount(locale, amount)} USDC
                          </p>
                        </div>
                        <div className="space-y-1 [overflow-wrap:anywhere]">
                          <p className="text-xs font-medium text-muted-foreground">{m.dealDetail.labelPymeBuyer}</p>
                          <p className="font-medium">{pymeName}</p>
                        </div>
                        <div className="space-y-1 [overflow-wrap:anywhere]">
                          <p className="text-xs font-medium text-muted-foreground">{m.dashboard.roles.investor}</p>
                          <p className="font-medium">{investorName ?? m.dashboard.seekingFunding}</p>
                        </div>
                        <div className="space-y-1 [overflow-wrap:anywhere]">
                          <p className="text-xs font-medium text-muted-foreground">{m.dealDetail.repaymentTitle}</p>
                          <p className="flex items-center gap-1.5 text-sm">
                            {hasEscrow ? (
                              <>
                                <Lock className="h-4 w-4 text-success" aria-hidden />
                                {m.dealDetail.tabOnchain}
                              </>
                            ) : (
                              <span className="text-muted-foreground">
                                {deliveryDone ? m.dashboard.supplierOrders.pending : m.dealDetail.repaymentDuePendingDelivery}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>

                    {isFunded ? (
                      <div>
                        <h3 className="mb-3 text-sm font-semibold text-muted-foreground">
                          {m.dealDetail.deliveryTitle}
                        </h3>
                        <div className="space-y-2">
                          <div
                            className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 [overflow-wrap:anywhere] ${
                              shipmentDone ? 'border-success bg-success/5' : 'border-border'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              {shipmentDone ? (
                                <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden />
                              ) : (
                                <Clock className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                              )}
                              <div>
                                <p className="font-medium">{m.dealDetail.deliveryConfirmShipCta}</p>
                                <p className="text-xs text-muted-foreground">
                                  {shipmentDone
                                    ? deal.tracking_id
                                      ? `${m.dealDetail.deliveryTrackingLabel}: ${deal.tracking_id}`
                                      : m.dealDetail.deliveryStatusInTransit
                                    : m.dealDetail.deliveryStepShipHint}
                                </p>
                              </div>
                            </div>
                            {needsShipment ? (
                              <Button asChild size="sm">
                                <Link href={`/deals/${deal.id}?action=ship`}>
                                  <Upload className="mr-2 h-4 w-4" aria-hidden />
                                  {m.dealDetail.deliveryConfirmShipCta}
                                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                                </Link>
                              </Button>
                            ) : null}
                          </div>
                          <div
                            className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 [overflow-wrap:anywhere] ${
                              deliveryDone ? 'border-success bg-success/5' : 'border-border'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              {deliveryDone ? (
                                <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden />
                              ) : (
                                <Clock className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                              )}
                              <div>
                                <p className="font-medium">{m.dashboard.supplierOrders.receipt}</p>
                                <p className="text-xs text-muted-foreground">
                                  {deliveryDone
                                    ? m.dealDetail.deliveryReceivedSuccess
                                    : shipmentDone
                                      ? m.dealDetail.deliveryAwaitingBuyer
                                      : m.dealDetail.deliveryAwaitingSupplier}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                      <span className="text-sm text-muted-foreground">
                        {m.dashboard.supplierOrders.more}
                      </span>
                      <Button asChild size="sm">
                        <Link href={`/deals/${deal.id}`}>
                          {m.investments.viewDeal}
                          <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
    </div>
  )
}
