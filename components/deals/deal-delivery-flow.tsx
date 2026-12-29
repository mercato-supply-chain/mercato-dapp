'use client'

import type { ReactNode } from 'react'
import { Package, Truck, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Deal } from '@/lib/types'
import { formatLocalizedDate } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'

export interface DealDeliveryFlowProps {
  deal: Deal
  /** Role-specific delivery action slot (e.g. SupplierShipActions or PymeConfirmDeliveryActions). */
  actions?: ReactNode
  /** Optional read-only status hint for viewers who cannot act on the current step. */
  statusNotice?: ReactNode
}

export function DealDeliveryFlow({
  deal,
  actions,
  statusNotice,
}: DealDeliveryFlowProps) {
  const { t, locale } = useI18n()

  if (deal.status === 'awaiting_funding') return null

  const isShipped = Boolean(deal.shippedAt)
  const isDelivered = Boolean(deal.deliveredAt)

  let statusLabel = t('dealDetail.deliveryStatusAwaitingShipment')
  let statusVariant: 'outline' | 'secondary' | 'default' = 'outline'
  if (isDelivered) {
    statusLabel = t('dealDetail.deliveryStatusDelivered')
    statusVariant = 'default'
  } else if (isShipped) {
    statusLabel = t('dealDetail.deliveryStatusInTransit')
    statusVariant = 'secondary'
  }

  return (
    <Card id="delivery-panel" className="scroll-mt-20">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="workspace-heading">{t('dealDetail.deliveryTitle')}</CardTitle>
            <CardDescription className="mt-1">
              {t('dealDetail.deliveryDescription')}
            </CardDescription>
          </div>
          <Badge variant={statusVariant}>{statusLabel}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <ol className="space-y-5 text-sm">
          <li className="flex gap-3">
            <div
              className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                isShipped ? 'bg-mist text-primary dark:bg-muted' : 'bg-muted text-muted-foreground'
              }`}
            >
              <Truck className="size-[18px]" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{t('dealDetail.deliveryStepShip')}</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">{t('dealDetail.deliveryStepShipHint')}</p>
              {isShipped ? (
                <div className="mt-3 space-y-1 rounded-xl bg-mist px-4 py-3 dark:bg-muted">
                  <p className="text-xs text-muted-foreground">
                    {t('dealDetail.deliveryShippedOn', {
                      date: formatLocalizedDate(deal.shippedAt!, locale),
                    })}
                  </p>
                  {deal.trackingId ? (
                    <p className="break-all text-sm font-medium">
                      <span className="mt-1 leading-relaxed text-muted-foreground">
                        {t('dealDetail.deliveryTrackingLabel')}:{' '}
                      </span>
                      {deal.trackingId}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </li>

          <li className="flex gap-3">
            <div
              className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                isDelivered
                  ? 'bg-mist text-primary dark:bg-muted'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              <Package className="size-[18px]" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{t('dealDetail.deliveryStepReceive')}</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {t('dealDetail.deliveryStepReceiveHint')}
              </p>
              {isDelivered && deal.deliveredAt ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  {t('dealDetail.deliveryReceivedOn', {
                    date: formatLocalizedDate(deal.deliveredAt, locale),
                  })}
                </p>
              ) : null}
            </div>
          </li>

          <li className="flex gap-3">
            <div
              className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                deal.repaymentStatus !== 'none' && deal.repaymentStatus !== 'order_confirmed'
                  ? 'bg-mist text-primary dark:bg-muted'
                  : deal.repaymentStatus === 'order_confirmed'
                    ? 'bg-primary/15 text-primary'
                    : 'bg-muted text-muted-foreground'
              }`}
            >
              <CheckCircle2 className="size-[18px]" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{t('dealDetail.deliveryStepRepayment')}</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {t('dealDetail.deliveryStepRepaymentHint')}
              </p>
            </div>
          </li>
        </ol>

        {actions}
        {statusNotice}
      </CardContent>
    </Card>
  )
}
