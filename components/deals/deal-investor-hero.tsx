'use client'

import type { ReactNode } from 'react'
import { Clock, Lock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { DealTerms } from './deal-terms'
import type { Deal, Reputation } from '@/lib/types'
import { DealPartyTrust } from '@/components/deals/deal-party-trust'
import { intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'

export interface DealInvestorHeroProps {
  deal: Deal
  fundingRemainingMs: number | null
  isFundingOpen: boolean
  pymeReputation: Reputation | null
  supplierReputation: Reputation | null
  reputationsLoading?: boolean
  /** Role-scoped funding action or status notice composed by the parent deal view. */
  actions?: ReactNode
}

function formatFundingRemaining(
  ms: number,
  t: (key: string, replacements?: Record<string, string | number>) => string,
): string {
  const totalMinutes = Math.floor(ms / (60 * 1000))
  if (totalMinutes < 60) return t('deals.fundingTimeMinutes', { n: Math.max(1, totalMinutes) })
  const totalHours = Math.floor(totalMinutes / 60)
  if (totalHours < 24) return t('deals.fundingTimeHours', { n: totalHours })
  const totalDays = Math.floor(totalHours / 24)
  return t('deals.fundingTimeDays', { n: totalDays })
}

export function DealInvestorHero({
  deal,
  fundingRemainingMs,
  isFundingOpen,
  pymeReputation,
  supplierReputation,
  reputationsLoading,
  actions,
}: DealInvestorHeroProps) {
  const { t, locale } = useI18n()

  return (
    <section className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge variant="secondary" className="bg-emerald-600/10 text-emerald-800 dark:text-emerald-300">
          {t('dealDetail.investorHeroBadge')}
        </Badge>
        {isFundingOpen && fundingRemainingMs != null && fundingRemainingMs > 0 && (
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" aria-hidden />
            {formatFundingRemaining(fundingRemainingMs, t)}
          </span>
        )}
      </div>

      <h1 className="market-heading mt-4 [overflow-wrap:anywhere]">{deal.productName}</h1>
      <p className="mt-3 text-base text-muted-foreground">
        {t('dealDetail.investorHeroQty', { qty: deal.quantity.toLocaleString(intlLocales[locale]) })}
      </p>

      <DealTerms deal={deal} showPayout />
      <div className="mt-5 flex flex-col gap-5 border-b pb-7 lg:flex-row lg:items-center lg:justify-between">
        <p className="flex max-w-xl items-start gap-2 text-sm leading-relaxed text-muted-foreground">
          <Lock className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
          {t(deal.rwaOptedIn ? 'dealDetail.poolFundingHint' : 'dealDetail.investorTrustLineDirect')}
        </p>
        {actions && <div className="w-full shrink-0 space-y-2 lg:max-w-xs">{actions}</div>}
      </div>

      <DealPartyTrust
        pymeName={deal.pymeName}
        pymeId={deal.pymeId}
        pymeReputation={pymeReputation}
        pymeStake={deal.pymeStakeAmount}
        pymeLoading={reputationsLoading}
        supplierName={deal.supplier}
        supplierId={deal.supplierId}
        supplierReputation={supplierReputation}
        supplierLoading={reputationsLoading}
      />
    </section>
  )
}
