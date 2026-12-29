import type { Locale } from '@/lib/i18n/config'
import { formatLocalizedDate, formatMoney } from '@/lib/i18n/format'
import type { SupplierCustomerActivity } from '@/lib/suppliers/get-supplier-commercial-activity'

type CustomerActivityTableProps = {
  locale: Locale
  items: SupplierCustomerActivity[]
  labels: {
    title: string
    customer: string
    products: string
    requests: string
    requestValue: string
    funded: string
    awaiting: string
    lastActivity: string
    empty: string
  }
}

export function CustomerActivityTable({ items, labels, locale }: CustomerActivityTableProps) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{labels.empty}</p>
  }

  return (
    <div className="record-list overflow-hidden rounded-2xl border">
      <table className="workspace-records w-full text-left text-sm">
        <caption className="sr-only">{labels.title}</caption>
        <thead className="border-b bg-muted/40 text-left">
          <tr>
            <th className="px-3 py-2 font-medium">{labels.customer}</th>
            <th className="px-3 py-2 font-medium">{labels.products}</th>
            <th className="px-3 py-2 font-medium">{labels.requests}</th>
            <th className="px-3 py-2 font-medium">{labels.requestValue}</th>
            <th className="px-3 py-2 font-medium">{labels.funded}</th>
            <th className="px-3 py-2 font-medium">{labels.awaiting}</th>
            <th className="px-3 py-2 font-medium">{labels.lastActivity}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.pymeId} className="border-b last:border-0">
              <td className="px-3 py-3">{item.pymeName}</td>
              <td data-label={labels.products} className="px-3 py-3">
                {item.productsRequested.join(', ')}
              </td>
              <td data-label={labels.requests} className="px-3 py-3 tabular-nums">
                {item.financingRequestCount}
              </td>
              <td data-label={labels.requestValue} className="px-3 py-3 tabular-nums">
                {formatMoney(locale, item.financingRequestValue)}
              </td>
              <td data-label={labels.funded} className="px-3 py-3 tabular-nums">
                {item.fundedRequestCount}
              </td>
              <td data-label={labels.awaiting} className="px-3 py-3 tabular-nums">
                {item.awaitingFundingCount}
              </td>
              <td data-label={labels.lastActivity} className="px-3 py-3">
                {formatLocalizedDate(item.mostRecentActivityAt, locale)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
