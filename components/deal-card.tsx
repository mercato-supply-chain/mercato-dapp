'use client'

import Link from 'next/link'
import { ChevronRight, Package } from 'lucide-react'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import { getFundingTimeRemainingMs } from '@/lib/deals'
import type { Deal } from '@/lib/types'
import { useI18n } from '@/lib/i18n/provider'

const STATUS_LABEL_KEY: Record<string, string> = {
  awaiting_funding: 'dealStatus.awaiting_funding',
  funded: 'dealStatus.funded',
  in_progress: 'dealStatus.in_progress',
  milestone_pending: 'dealStatus.milestone_pending',
  completed: 'dealStatus.completed',
  disputed: 'dealStatus.disputed',
  released: 'dealStatus.released',
}

export function DealCard({ deal, listIndex }: { deal: Deal; listIndex?: number }) {
  const { t } = useI18n()
  const staggerMs =
    listIndex != null ? Math.min(listIndex * 42, 360) : undefined
  const statusLabelKey =
    STATUS_LABEL_KEY[deal.status] ?? STATUS_LABEL_KEY.awaiting_funding
  const expired = deal.status === 'awaiting_funding' && deal.fundingStatus === 'expired'
  const isOpen = deal.status === 'awaiting_funding' && !expired
  const isFundingPhase =
    deal.fundingStatus === 'open' || deal.fundingStatus === 'extended'
  const completedMilestones = deal.milestones.filter(
    (m) => m.status === 'completed',
  ).length
  const hasBonus =
    typeof deal.yieldBonusApr === 'number' && deal.yieldBonusApr > 0
  const fundingRemainingMs = getFundingTimeRemainingMs(deal.fundingExpiresAt)
  const showRemainingFundingTime =
    isFundingPhase &&
    isOpen &&
    fundingRemainingMs != null &&
    fundingRemainingMs > 0

  const formatFundingRemaining = (ms: number): string => {
    const totalMinutes = Math.floor(ms / (60 * 1000))
    if (totalMinutes < 60) {
      return t('deals.fundingTimeMinutes', { n: Math.max(1, totalMinutes) })
    }
    const totalHours = Math.floor(totalMinutes / 60)
    if (totalHours < 24) {
      return t('deals.fundingTimeHours', { n: totalHours })
    }
    const totalDays = Math.floor(totalHours / 24)
    return t('deals.fundingTimeDays', { n: totalDays })
  }

  return (
    <Link
      href={`/deals/${deal.id}`}
      className={cn(
        'mb-3 grid min-w-0 gap-4 [overflow-wrap:anywhere] rounded-2xl border border-border p-5 transition-colors',
        'md:grid-cols-[auto_minmax(0,1fr)_auto_auto] md:items-center md:gap-8',
        'hover:border-evergreen/50 hover:bg-muted/30 sm:p-6',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
      )}
      style={{
        contentVisibility: 'auto',
        containIntrinsicSize: '0px 420px',
        ...(staggerMs != null ? { animationDelay: `${staggerMs}ms` } : undefined),
      }}
    >
      <span className="hidden size-12 place-items-center rounded-full bg-mist text-evergreen md:grid">
        <Package size={24} aria-hidden />
      </span>
      <div className="min-w-0">
        <h2 className="mb-1 text-lg font-semibold tracking-tight [overflow-wrap:anywhere]">{deal.productName}</h2>
        {(deal.pymeName || deal.supplier) && (
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            {deal.pymeName && (
              <p className="text-sm font-medium">
                <span className="mr-1.5 text-xs font-normal text-muted-foreground">
                  {t('common.buyer')}
                </span>
                <span>{deal.pymeName}</span>
              </p>
            )}
            {deal.supplier && (
              <p className="text-xs text-muted-foreground">
                <span className="mr-1">{t('common.supplier')}</span>
                <span className="font-medium text-foreground/80">
                  {deal.supplier}
                </span>
              </p>
            )}
          </div>
        )}

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
          <span
            className={cn(
              isOpen ? 'font-medium text-accent' : 'text-muted-foreground',
            )}
          >
            {t(expired ? 'dealDetail.fundingExpired' : statusLabelKey)}
          </span>
          {deal.category && (
            <>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{deal.category}</span>
            </>
          )}
          {showRemainingFundingTime && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {formatFundingRemaining(fundingRemainingMs)}
              </span>
            </>
          )}
          {deal.milestones.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {t('deals.completedProgress', {
                  completed: completedMilestones,
                  total: deal.milestones.length,
                })}
              </span>
            </>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-3 border-t pt-4 sm:gap-8 md:border-0 md:pt-0 md:text-right">
        <div>
          <dt className="text-xs text-muted-foreground">
            {t('common.amount')}
          </dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums tracking-tight text-foreground sm:text-xl">
            <span>{formatCurrency(deal.priceUSDC)}</span>{' '}
            <span className="text-xs font-normal text-muted-foreground">
              {t('deals.usdc')}
            </span>
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted-foreground">
            {t('common.term')}
          </dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums tracking-tight text-foreground sm:text-xl">
            <span>{deal.term}</span>{' '}
            <span className="text-xs font-normal text-muted-foreground">
              {t('common.days')}
            </span>
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted-foreground">
            {t('deals.apr')}
          </dt>
          <dd className="mt-0.5 text-lg font-semibold tracking-tight tabular-nums text-foreground sm:text-xl">
            {deal.yieldAPR != null ? `${Number(deal.yieldAPR.toFixed(2))}%` : '—'}
            {hasBonus && (
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                {t('deals.bonusApr')}
              </span>
            )}
          </dd>
        </div>
      </dl>
      <ChevronRight size={19} className="hidden text-muted-foreground md:block" aria-hidden />
    </Link>
  )
}
