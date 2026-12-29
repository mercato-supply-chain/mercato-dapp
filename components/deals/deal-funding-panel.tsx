'use client'

import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { Deal } from '@/lib/types'
import { DealTerms } from './deal-terms'
import { formatLocalizedDate } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'

export interface DealFundingPanelProps {
  deal: Deal
  isFundingOpen: boolean
  fundingRemainingMs?: number | null
  /** Optional header action (such as Edit Deal link for eligible owners/admins). */
  headerSlot?: ReactNode
  /** Optional admin RWA settlement control. */
  settlementAction?: ReactNode
  /** Explicit role-specific funding action variant composed by the parent view. */
  actions?: ReactNode
}

function getDealStatusBadge(
  deal: Deal,
  t: ReturnType<typeof useI18n>['t'],
): { label: string; color: string; bgColor: string } {
  const statusConfig = {
    awaiting_funding: { label: t('dealStatus.awaiting_funding'), color: 'text-primary', bgColor: 'bg-accent/10' },
    funded: { label: t('dealStatus.funded'), color: 'text-primary', bgColor: 'bg-success/10' },
    in_progress: { label: t('dealStatus.in_progress'), color: 'text-amber-800 dark:text-amber-300', bgColor: 'bg-warning/10' },
    milestone_pending: { label: t('dealStatus.milestone_pending'), color: 'text-amber-800 dark:text-amber-300', bgColor: 'bg-warning/10' },
    completed: { label: t('dealStatus.completed'), color: 'text-primary', bgColor: 'bg-success/10' },
    disputed: { label: t('dealStatus.disputed'), color: 'text-destructive', bgColor: 'bg-destructive/10' },
    released: { label: t('dealStatus.released'), color: 'text-primary', bgColor: 'bg-success/10' },
  }
  const fundingConfig = {
    open: { label: t('deals.openForFunding'), color: 'text-primary', bgColor: 'bg-accent/10' },
    extended: { label: t('dealDetail.fundingPillExtended'), color: 'text-amber-800 dark:text-amber-300', bgColor: 'bg-warning/10' },
    expired: { label: t('dealDetail.fundingPillExpired'), color: 'text-destructive', bgColor: 'bg-destructive/10' },
    funded: { label: t('dealDetail.fundingPillFundedShort'), color: 'text-primary', bgColor: 'bg-success/10' },
  }
  return deal.status === 'awaiting_funding'
    ? fundingConfig[deal.fundingStatus]
    : statusConfig[deal.status]
}

function formatFundingRemaining(
  ms: number,
  t: ReturnType<typeof useI18n>['t'],
): string {
  const mins = Math.floor(ms / 60000)
  if (mins < 60) return t('deals.fundingTimeMinutes', { n: Math.max(1, mins) })
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return t('deals.fundingTimeHours', { n: hrs })
  return t('deals.fundingTimeDays', { n: Math.floor(hrs / 24) })
}

/**
 * Shared frame for deal status, funding window countdown, core deal terms, and a
 * composed role-specific funding action slot. Contains zero role boolean flags
 * and never imports investor funding controls directly.
 */
export function DealFundingPanel({
  deal,
  isFundingOpen,
  fundingRemainingMs = null,
  headerSlot,
  settlementAction,
  actions,
}: DealFundingPanelProps) {
  const { t, locale } = useI18n()
  const status = getDealStatusBadge(deal, t)

  return (
    <div className="mb-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-[1_1_26rem]">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${status.color} ${status.bgColor} ring-current/20`}
            >
              <span
                className="size-1.5 rounded-full bg-current"
                aria-hidden
              />
              {status.label}
            </span>
            {deal.category ? (
              <Badge variant="outline" className="capitalize">
                {deal.category}
              </Badge>
            ) : null}
            {(deal.yieldBonusApr ?? 0) > 0 ? (
              <Badge variant="secondary" className="gap-1 bg-success/10 text-primary">
                <Sparkles className="h-3 w-3" aria-hidden />
                +{deal.yieldBonusApr}% {t('deals.bonusApr').replace('+', '')}
              </Badge>
            ) : null}
          </div>
          <h1 className="market-heading mb-3 [overflow-wrap:anywhere]">
            {deal.productName}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
            {deal.description || t('dealDetail.descriptionFallback', { name: deal.pymeName })}
          </p>
        </div>

        {headerSlot || settlementAction || actions ? (
          <div className="flex min-w-0 max-w-full flex-col items-stretch gap-2 empty:hidden sm:max-w-sm sm:items-end">
            {headerSlot}
            {settlementAction}
            {actions}
          </div>
        ) : null}
      </div>

      {deal.status === 'awaiting_funding' && deal.fundingExpiresAt ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {t('dealDetail.fundingDeadline')} {formatLocalizedDate(deal.fundingExpiresAt, locale)}
          {isFundingOpen && fundingRemainingMs != null && fundingRemainingMs > 0
            ? ` (${formatFundingRemaining(fundingRemainingMs, t)})`
            : ''}
        </p>
      ) : null}

      <DealTerms deal={deal} />
    </div>
  )
}
