import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Package, Upload, ArrowRight } from 'lucide-react'
import { getServerDictionary, tr } from '@/lib/i18n/server'

const PAGE_SIZE = 10

export default async function DeliveriesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const { page: pageParam } = await searchParams
  const parsedPage = Number.parseInt(pageParam ?? '1', 10)
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
  const from = (page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  const dictionaryPromise = getServerDictionary()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('user_type')
    .eq('id', user.id)
    .single()

  if (profile?.user_type !== 'supplier') {
    redirect('/dashboard')
  }

  const { data: myCompanies } = await supabase
    .from('supplier_companies')
    .select('id')
    .eq('owner_id', user.id)
  const companyIds = (myCompanies ?? []).map((c) => c.id)

  const {
    data: deals,
    count,
    error,
  } = companyIds.length > 0
    ? await supabase
        .from('deals')
        .select(
          `
      id,
      title,
      product_name,
      status,
      tracking_id,
      shipped_at,
      delivered_at
    `,
          { count: 'exact' },
        )
        .in('supplier_id', companyIds)
        .in('status', ['funded', 'in_progress'])
        .is('shipped_at', null)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to)
    : { data: null, count: 0, error: null }

  if (error?.code === 'PGRST103' && page > 1) redirect('/dashboard/deliveries')
  if (error) throw new Error('Unable to load deliveries', { cause: error })

  const pendingShipments = deals ?? []
  const totalCount = count ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  if (page > totalPages) redirect('/dashboard/deliveries?page=' + totalPages)
  const hasNextPage = page < totalPages
  const hasPrevPage = page > 1
  const m = await dictionaryPromise
  const pagination = tr(m, 'supplierActivity.pagination', { page, total: totalPages })

  const dealStatusLabel = (status: string) => {
    const labels = m.dealStatus as Record<string, string>
    return labels[status] ?? status.replace(/_/g, ' ')
  }

  return (
    <div className="workspace-page">
      <div className="mb-6">
        <h1 className="market-heading">{m.deliveries.title}</h1>
        <p className="text-muted-foreground">{m.deliveries.description}</p>
      </div>

      {pendingShipments.length === 0 && totalCount === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" aria-hidden />
              {m.deliveries.emptyTitle}
            </CardTitle>
            <CardDescription>{m.deliveries.emptyDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/dashboard">
                {m.deliveries.backDashboard}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {pendingShipments.map((deal) => {
            const d = deal as {
              id: string
              title: string
              product_name: string
              status: string
            }
            const title = d.product_name || d.title
            return (
              <Card key={d.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-lg">{title}</CardTitle>
                      <CardDescription className="mt-1">{m.deliveries.shipPendingHint}</CardDescription>
                    </div>
                    <Badge variant={d.status === 'funded' ? 'default' : 'secondary'}>
                      {d.status === 'funded' ? m.deliveries.statusFunded : dealStatusLabel(d.status)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <Button asChild size="sm">
                    <Link href={`/deals/${d.id}?action=ship`}>
                      <Upload className="mr-2 h-4 w-4" aria-hidden />
                      {m.deliveries.openDealUpload}
                      <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )
          })}
          {totalPages > 1 ? (
            <nav
              className="flex flex-wrap items-center justify-between gap-3 pt-2"
              aria-label={pagination}
            >
              {hasPrevPage ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={'/dashboard/deliveries?page=' + (page - 1)}>
                    {m.supplierActivity.prevPage}
                  </Link>
                </Button>
              ) : (
                <Button disabled variant="outline" size="sm">
                  {m.supplierActivity.prevPage}
                </Button>
              )}
              <span className="text-sm text-muted-foreground">{pagination}</span>
              {hasNextPage ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={'/dashboard/deliveries?page=' + (page + 1)}>
                    {m.supplierActivity.nextPage}
                  </Link>
                </Button>
              ) : (
                <Button disabled variant="outline" size="sm">
                  {m.supplierActivity.nextPage}
                </Button>
              )}
            </nav>
          ) : null}
        </div>
      )}
    </div>
  )
}
