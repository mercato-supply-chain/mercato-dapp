import { investorFundingTotal } from '@/lib/deals/fees'
import { computeInvestorReturns } from '@/lib/deals/investor-metrics'
import { formatAmount, intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import type { Deal } from '@/lib/types'

/** Whole-order totals. A pool participant's personal quote belongs in the funding dialog. */
export function DealTerms({ deal, showPayout = false }: { deal: Deal; showPayout?: boolean }) {
  const { t, locale } = useI18n()
  const rate = deal.yieldAPR
  const fundingTotal = deal.investorFundingTotal || investorFundingTotal(deal.priceUSDC)
  const { total } = computeInvestorReturns(deal.priceUSDC, rate ?? 0, deal.term)
  const terms = [
    { label: t('landing.hero.deal.invoice'), value: formatAmount(locale, deal.priceUSDC), unit: 'USDC' },
    { label: t('dealDetail.investorCost'), value: formatAmount(locale, fundingTotal), unit: 'USDC' },
    ...(showPayout ? [{ label: t('dealDetail.estimatedPayout'), value: formatAmount(locale, total), unit: 'USDC' }] : []),
    { label: t('deals.apr'), value: rate != null ? `${rate.toLocaleString(intlLocales[locale])}%` : '—' },
    { label: t('common.term'), value: deal.term, unit: t('common.days') },
  ]

  return (
    <dl className={`workspace-summary mt-7 grid-cols-2 gap-x-4 sm:gap-x-0 ${
      showPayout ? 'sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-4'
    }`}>
      {terms.map(({ label, value, unit }) => (
        <div key={label} className="flex flex-col justify-between">
          <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
          <dd className="mt-2 flex flex-wrap items-baseline gap-x-1.5 text-xl font-semibold tabular-nums tracking-tight text-pine [overflow-wrap:anywhere] dark:text-white xl:text-2xl">
            {value}
            {unit && <span className="text-sm font-medium tracking-normal text-muted-foreground">{unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
