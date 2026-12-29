import type { Locale } from '@/lib/i18n/config'
import { WorkspaceMetrics } from '@/components/dashboard/workspace-metrics'
import { formatMoney } from '@/lib/i18n/format'
import type { SupplierCommercialSummary } from '@/lib/suppliers/get-supplier-commercial-activity'

type SummaryCardsProps = {
  locale: Locale
  summary: SupplierCommercialSummary
  labels: {
    openRequests: string
    activeFinanced: string
    completedFinanced: string
    pendingShipments: string
    totalVolume: string
  }
}

export function SupplierActivitySummaryCards({ locale, summary, labels }: SummaryCardsProps) {
  const items = [
    { label: labels.openRequests, value: String(summary.openFinancingRequests) },
    { label: labels.activeFinanced, value: String(summary.activeFinancedSales) },
    { label: labels.completedFinanced, value: String(summary.completedFinancedSales) },
    { label: labels.pendingShipments, value: String(summary.pendingShipments) },
    { label: labels.totalVolume, value: formatMoney(locale, summary.totalFinancedVolume) },
  ]

  return <WorkspaceMetrics items={items} columns={5} />
}
