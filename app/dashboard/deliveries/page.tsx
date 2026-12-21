import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Package, Upload, ArrowRight } from 'lucide-react'
import { getServerDictionary } from '@/lib/i18n/server'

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
  const { data: { user } } = await supabase.auth.getUser()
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

  const { data: deals, count } = companyIds.length > 0
    ? await supabase
        .from('deals')
        .select(`
      id,
      title,
      product_name,
      status,
      tracking_id,
      shipped_at,
      delivered_at
    `)
        .in('supplier_id', companyIds)
        .in('status', ['funded', 'in_progress'])
        .is('shipped_at', null)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to)
    : { data: null, count: 0 }

  const pendingShipments = deals ?? []
  const totalCount = count ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const hasNextPage = page < totalPages
  const hasPrevPage = page > 1
  const m = await dictionaryPromise

  const dealStatusLabel = (status: string) => {
    const labels = m.dealStatus as Record<string, string>
    return labels[status] ?? status.replace(/_/g, ' ')
  }

  return (
          <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">{m.deliveries.title}</h1>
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
            {pendingShipments.length === 0 && totalCount > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" aria-hidden />
                    {m.deliveries.emptyTitle}
                  </CardTitle>
                  <CardDescription>{m.deliveries.emptyDescription}</CardDescription>
                </CardHeader>
              </Card>
            ) : null}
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
                        <CardDescription className="mt-1">
                          {m.deliveries.shipPendingHint}
                        </CardDescription>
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
                className="flex items-center justify-between gap-4 pt-2"
                aria-label="Pagination"
              >
                <Button asChild variant="outline" size="sm" disabled={!hasPrevPage}>
                  <Link
                    href={`/dashboard/deliveries?page=${Math.max(1, page - 1)}`}
                    aria-disabled={!hasPrevPage}
                  >
                    Previous
                  </Link>
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {totalPages}
                </span>
                <Button asChild variant="outline" size="sm" disabled={!hasNextPage}>
                  <Link
                    href={`/dashboard/deliveries?page=${Math.min(totalPages, page + 1)}`}
                    aria-disabled={!hasNextPage}
                  >
                    Next
                  </Link>
                </Button>
              </nav>
            ) : null}
          </div>
        )}
    </div>
  )
}
