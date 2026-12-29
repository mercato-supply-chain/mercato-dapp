'use client'

import { useI18n } from '@/lib/i18n/provider'
import { formatMoney } from '@/lib/i18n/format'
import { DirectoryBrowser } from '@/components/directory/directory-browser'
import { BusinessCard, BusinessMetrics } from '@/components/directory/business-card'
import { businessName } from '@/components/directory/business-identity'

export type Investor = {
  id: string
  company_name: string | null
  full_name: string | null
  contact_name: string | null
  bio: string | null
  country: string | null
  sector: string | null
  verified: boolean
  deal_count: number
  active_deals: number
  completed_deals: number
  total_invested: number
}

export function InvestorsList({ initialInvestors }: { initialInvestors: Investor[] }) {
  const { messages: m, locale } = useI18n()
  return (
    <DirectoryBrowser
      kind="investors"
      rows={initialInvestors}
      sorts={[
        { key: 'deployed', label: m.directory.mostDeployed, value: (row) => row.total_invested },
        { key: 'deals', label: m.directory.mostDeals, value: (row) => row.deal_count },
      ]}
    >
      {(row, href) => (
        <BusinessCard key={row.id} row={row} name={businessName(row, m.investorsPage.investorFallback)}
          href={href} action={m.investorsPage.viewProfile}>
          {!row.deal_count && <p className="mb-3 text-sm text-muted-foreground">{m.investorsPage.noDealsFundedYet}</p>}
          <BusinessMetrics items={[
            [m.investorDetail.statTotalDeployed, formatMoney(locale, row.total_invested)],
            [m.investorDetail.statDealsCount, row.deal_count],
            [m.investorDetail.statActiveDeals, row.active_deals],
            [m.investorDetail.statCompleted, row.completed_deals],
          ]} />
        </BusinessCard>
      )}
    </DirectoryBrowser>
  )
}
