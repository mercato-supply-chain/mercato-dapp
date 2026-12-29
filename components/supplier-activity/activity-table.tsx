import type { Locale } from '@/lib/i18n/config'
import Link from 'next/link'
import { formatLocalizedDate, formatMoney } from '@/lib/i18n/format'
import type { SupplierCommercialActivityItem } from '@/lib/suppliers/get-supplier-commercial-activity'
import type { SupplierCommercialState } from '@/lib/suppliers/commercial-states'
import { CommercialStatusBadge } from './commercial-status-badge'

type ActivityTableProps = {
  locale: Locale
  items: SupplierCommercialActivityItem[]
  stateLabels: Record<SupplierCommercialState, string>
  labels: {
    title: string
    product: string
    customer: string
    company: string
    amount: string
    quantity: string
    unitPrice: string
    status: string
    investor: string
    created: string
    funded: string
    shipped: string
    viewDeal: string
    empty: string
  }
}

export function SupplierActivityTable({ locale, items, stateLabels, labels }: ActivityTableProps) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{labels.empty}</p>
  }

  return (
    <div className="record-list overflow-hidden rounded-2xl border">
      <table className="workspace-records wide-records w-full text-left text-sm">
        <caption className="sr-only">{labels.title}</caption>
        <thead className="border-b bg-muted/40 text-left">
          <tr>
            <th className="px-3 py-2 font-medium">{labels.product}</th>
            <th className="px-3 py-2 font-medium">{labels.customer}</th>
            <th className="px-3 py-2 font-medium">{labels.company}</th>
            <th className="px-3 py-2 font-medium">{labels.amount}</th>
            <th className="px-3 py-2 font-medium">{labels.quantity}</th>
            <th className="px-3 py-2 font-medium">{labels.unitPrice}</th>
            <th className="px-3 py-2 font-medium">{labels.status}</th>
            <th className="px-3 py-2 font-medium">{labels.investor}</th>
            <th className="px-3 py-2 font-medium">{labels.created}</th>
            <th className="px-3 py-2 font-medium">{labels.funded}</th>
            <th className="px-3 py-2 font-medium">{labels.shipped}</th>
            <th className="px-3 py-2 font-medium">{labels.viewDeal}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.dealId} className="border-b last:border-0">
              <td className="px-3 py-3">{item.productName}</td>
              <td data-label={labels.customer} className="px-3 py-3">
                {item.pymeName}
              </td>
              <td data-label={labels.company} className="px-3 py-3">
                {item.supplierCompanyName}
              </td>
              <td data-label={labels.amount} className="px-3 py-3 tabular-nums">
                {formatMoney(locale, item.amount)}
              </td>
              <td data-label={labels.quantity} className="px-3 py-3 tabular-nums">
                {item.productQuantity}
              </td>
              <td data-label={labels.unitPrice} className="px-3 py-3 tabular-nums">
                {formatMoney(locale, item.productUnitPrice)}
              </td>
              <td data-label={labels.status} className="px-3 py-3">
                <CommercialStatusBadge
                  state={item.commercialState}
                  label={stateLabels[item.commercialState]}
                />
              </td>
              <td data-label={labels.investor} className="px-3 py-3">
                {item.investorName ?? '—'}
              </td>
              <td data-label={labels.created} className="px-3 py-3">
                {formatLocalizedDate(item.createdAt, locale)}
              </td>
              <td data-label={labels.funded} className="px-3 py-3">
                {formatLocalizedDate(item.fundedAt, locale)}
              </td>
              <td data-label={labels.shipped} className="px-3 py-3">
                {formatLocalizedDate(item.shippedAt, locale)}
              </td>
              <td className="px-3 py-3">
                <Link
                  href={`/deals/${item.dealId}`}
                  className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 font-medium text-primary-foreground underline-offset-4 hover:underline"
                >
                  {labels.viewDeal}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
