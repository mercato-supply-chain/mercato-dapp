'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/provider'
import type { PositionPayoutSchedule } from '@/lib/trustless/repayment-position-payout'

export function AdminPositionSchedule({ dealId, assetId, disabled, onApply }: {
  dealId: string
  assetId: string
  disabled: boolean
  onApply: (schedule: PositionPayoutSchedule) => Promise<void>
}) {
  const { t } = useI18n()
  const [reviewed, setReviewed] = useState<PositionPayoutSchedule>()
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const review = async () => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      const response = await fetch(`/api/rwa/repayment/schedule?dealId=${dealId}`, { cache: 'no-store' })
      const { schedule, message } = await response.json()
      if (!response.ok || schedule?.assetId !== assetId) {
        throw new Error(message ?? t('dealDetail.scheduleUnavailable'))
      }
      if (reviewed && reviewed.commitment === schedule.commitment) {
        await onApply(reviewed)
      } else {
        setReviewed(schedule)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('dealDetail.scheduleUnavailable'))
    } finally {
      setBusy(false)
      lock.current = false
    }
  }

  return (
    <div className="space-y-3">
      {reviewed?.milestones.map(m => (
        <div key={m.positionId} className="text-sm">
          <div className="break-all font-mono text-xs">{m.receiver}</div>
          {t('dealDetail.scheduleAmounts', {
            gross: String(m.amount),
            net: String(Number(m.netAtomic) / 10 ** reviewed.assetDecimals),
          })}
        </div>
      ))}
      <Button disabled={busy || disabled} onClick={review} type="button">
        {reviewed ? t('dealDetail.scheduleApply') : t('dealDetail.scheduleReview')}
      </Button>
    </div>
  )
}
