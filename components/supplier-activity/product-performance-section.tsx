import type { Locale } from '@/lib/i18n/config'
import { ProductPerformanceTable } from './product-performance-table'
import type { SupplierProductPerformance } from '@/lib/suppliers/get-supplier-commercial-activity'
import type { buildProductPerformanceTableLabels } from '@/lib/suppliers/supplier-activity-labels'

type ProductPerformanceSectionProps = {
  locale: Locale
  sectionTitle: string
  items: SupplierProductPerformance[]
  labels: ReturnType<typeof buildProductPerformanceTableLabels>
}

export function SupplierProductPerformanceSection({
  locale,
  sectionTitle,
  items,
  labels,
}: ProductPerformanceSectionProps) {
  return (
    <section className="space-y-3">
      <h2 className="workspace-heading">{sectionTitle}</h2>
      <ProductPerformanceTable locale={locale} items={items} labels={labels} />
    </section>
  )
}
