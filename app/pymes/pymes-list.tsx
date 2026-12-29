'use client'

import { useI18n } from '@/lib/i18n/provider'
import { formatMoney } from '@/lib/i18n/format'
import { DirectoryBrowser } from '@/components/directory/directory-browser'
import { BusinessCard, BusinessMetrics } from '@/components/directory/business-card'
import { businessName } from '@/components/directory/business-identity'
import type { PymeReputation, PymeReputationTier } from '@/lib/pyme-reputation'
import { ReputationTooltip } from '@/components/reputation-tooltip'

export type Smb = {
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
  reputation: PymeReputation
  reputationTier: PymeReputationTier
  totalRepaid: number
  completionRate: number
}

export function PymesList({ initialSmbs }: { initialSmbs: Smb[] }) {
  const { messages: m, locale } = useI18n()
  return (
    <DirectoryBrowser
      kind="pymes"
      rows={initialSmbs}
      sorts={[
        { key: 'deals', label: m.directory.mostDeals, value: (row) => row.deal_count },
        { key: 'repaid', label: m.directory.mostRepaid, value: (row) => row.totalRepaid },
        { key: 'completion', label: m.pymesPage.completionRate, value: (row) => row.reputation.stats.dealsFunded ? row.completionRate : -1 },
      ]}
    >
      {(row, href) => (
        <BusinessCard key={row.id} row={row} name={businessName(row, m.pymesPage.smbFallback)}
          href={href} expandBio={!row.deal_count} action={m.pymesPage.viewProfile}>
          {row.deal_count ? (
            <>
              <div className="mb-3 flex items-center gap-1 text-sm font-medium text-primary">
                {m.directory.tiers[row.reputationTier]}
                <ReputationTooltip reputation={row.reputation} triggerClassName="relative" />
              </div>
              <BusinessMetrics items={[
                [m.investorDetail.statDealsCount, row.deal_count],
                [m.smbDetail.statActiveDeals, row.active_deals],
                [m.smbDetail.statTotalRepaid, formatMoney(locale, row.totalRepaid)],
              ]} />
              {row.reputation.stats.dealsFunded > 0 && (
                <div className="mt-3">
                  <div className="flex justify-between gap-2 text-xs text-muted-foreground">
                    {m.pymesPage.completionRate}
                    <span>{Math.round(row.completionRate * 100)}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${row.completionRate * 100}%` }} />
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{m.pymesPage.noDealsYetMercato}</p>
          )}
        </BusinessCard>
      )}
    </DirectoryBrowser>
  )
}
