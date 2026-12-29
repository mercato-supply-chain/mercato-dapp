import type { Locale } from '@/lib/i18n/config'
import { formatMoney, intlLocales } from '@/lib/i18n/format'
import type { SupplierProductPerformance } from '@/lib/suppliers/get-supplier-commercial-activity'

type ProductPerformanceTableProps = {
  locale: Locale
  items: SupplierProductPerformance[]
  labels: {
    title: string
    product: string
    category: string
    requests: string
    funded: string
    conversion: string
    financedVolume: string
    completedVolume: string
    empty: string
  }
}

export function ProductPerformanceTable({ locale, items, labels }: ProductPerformanceTableProps) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{labels.empty}</p>
  }

  return (
    <div className="record-list overflow-hidden rounded-2xl border">
      <table className="workspace-records w-full text-left text-sm">
        <caption className="sr-only">{labels.title}</caption>
        <thead className="border-b bg-muted/40 text-left">
          <tr>
            <th className="px-3 py-2 font-medium">{labels.product}</th>
            <th className="px-3 py-2 font-medium">{labels.category}</th>
            <th className="px-3 py-2 font-medium">{labels.requests}</th>
            <th className="px-3 py-2 font-medium">{labels.funded}</th>
            <th className="px-3 py-2 font-medium">{labels.conversion}</th>
            <th className="px-3 py-2 font-medium">{labels.financedVolume}</th>
            <th className="px-3 py-2 font-medium">{labels.completedVolume}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.productId} className="border-b last:border-0">
              <td className="px-3 py-3">{item.productName}</td>
              <td data-label={labels.category} className="px-3 py-3">
                {item.category}
              </td>
              <td data-label={labels.requests} className="px-3 py-3 tabular-nums">
                {item.financingRequestCount}
              </td>
              <td data-label={labels.funded} className="px-3 py-3 tabular-nums">
                {item.fundedRequestCount}
              </td>
              <td data-label={labels.conversion} className="px-3 py-3 tabular-nums">
                {item.financingConversionRate.toLocaleString(intlLocales[locale], {
                  style: 'percent',
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
              </td>
              <td data-label={labels.financedVolume} className="px-3 py-3 tabular-nums">
                {formatMoney(locale, item.financedVolume)}
              </td>
              <td data-label={labels.completedVolume} className="px-3 py-3 tabular-nums">
                {formatMoney(locale, item.completedVolume)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
