import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getServerDictionary, getServerLocale } from '@/lib/i18n/server'
import { getSupplierCommercialActivity } from '@/lib/suppliers/get-supplier-commercial-activity'
import { authorizeSupplierActivityAccess } from '@/lib/suppliers/supplier-activity-authorization'
import {
  parseSupplierActivityParams,
  type SupplierActivityRawParams,
} from '@/lib/suppliers/supplier-activity-params'
import { SUPPLIER_COMMERCIAL_STATES } from '@/lib/suppliers/commercial-states'
import {
  buildActivityTableLabels,
  buildCustomerActivityTableLabels,
  buildFiltersFormLabels,
  buildPaginationLabels,
  buildProductPerformanceTableLabels,
  buildSummaryCardLabels,
  getSupplierActivityStateLabels,
} from '@/lib/suppliers/supplier-activity-labels'
import { SupplierActivitySummaryCards } from '@/components/supplier-activity/summary-cards'
import { SupplierActivityFiltersForm } from '@/components/supplier-activity/filters-form'
import { SupplierActivitySection } from '@/components/supplier-activity/activity-section'
import { SupplierProductPerformanceSection } from '@/components/supplier-activity/product-performance-section'
import { SupplierCustomerActivitySection } from '@/components/supplier-activity/customer-activity-section'

type PageProps = {
  searchParams: Promise<SupplierActivityRawParams>
}

export default async function SupplierActivityPage({ searchParams }: PageProps) {
  const [m, locale] = await Promise.all([getServerDictionary(), getServerLocale()])
  const rawParams = await searchParams
  const supabase = await createClient()

  const auth = await authorizeSupplierActivityAccess(supabase)
  if (auth.status === 'unauthenticated') redirect('/auth/login')
  if (auth.status === 'unauthorized') redirect('/dashboard')

  const filters = parseSupplierActivityParams(rawParams)

  const data = await getSupplierCommercialActivity(supabase, auth.userId, {
    companyId: filters.companyId,
    productId: filters.productId,
    category: filters.category,
    commercialStatus: filters.commercialStatus,
    dateFrom: filters.dateFromISO,
    dateTo: filters.dateToISO,
    page: filters.page,
    pageSize: 20,
  })

  if (!data) {
    return (
      <div className="workspace-page">
        <p className="text-muted-foreground">{m.supplierActivity.loadError}</p>
      </div>
    )
  }

  const stateLabels = getSupplierActivityStateLabels(m.supplierActivity)
  const filterQuery = {
    company: filters.companyId,
    product: filters.productId,
    category: filters.category,
    status: filters.commercialStatus,
    dateFrom: filters.dateFrom,
    dateTo: filters.dateTo,
  }

  const totalPages = Math.max(1, Math.ceil(data.activityTotal / data.pageSize))

  return (
    <div className="workspace-page space-y-8">
      <div>
        <h1 className="market-heading">{m.supplierActivity.title}</h1>
        <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
          {m.supplierActivity.description}
        </p>
      </div>

      <SupplierActivitySummaryCards
        locale={locale}
        summary={data.summary}
        labels={buildSummaryCardLabels(m.supplierActivity)}
      />

      <SupplierActivityFiltersForm
        companies={data.companies}
        products={data.filterProducts}
        categories={data.filterCategories}
        commercialStates={SUPPLIER_COMMERCIAL_STATES}
        stateLabels={stateLabels}
        labels={buildFiltersFormLabels(m.supplierActivity)}
        values={{
          companyId: filters.companyId,
          productId: filters.productId,
          productName: data.filterProducts.find((p) => p.id === filters.productId)?.name,
          category: filters.category,
          commercialStatus: filters.commercialStatus,
          dateFrom: filters.dateFrom,
          dateTo: filters.dateTo,
        }}
      />

      <SupplierActivitySection
        locale={locale}
        sectionTitle={m.supplierActivity.activityTitle}
        items={data.activity}
        stateLabels={stateLabels}
        tableLabels={buildActivityTableLabels(m.supplierActivity)}
        page={filters.page}
        totalPages={totalPages}
        filterQuery={filterQuery}
        paginationLabels={buildPaginationLabels(m.supplierActivity)}
      />

      {data.productPerformance.length > 0 && (
        <SupplierProductPerformanceSection
          locale={locale}
          sectionTitle={m.supplierActivity.productPerformanceTitle}
          items={data.productPerformance}
          labels={buildProductPerformanceTableLabels(m.supplierActivity)}
        />
      )}

      <SupplierCustomerActivitySection
        locale={locale}
        sectionTitle={m.supplierActivity.customerActivityTitle}
        items={data.customerActivity}
        labels={buildCustomerActivityTableLabels(m.supplierActivity)}
      />
    </div>
  )
}
