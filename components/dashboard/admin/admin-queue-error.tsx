'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/provider'

export function AdminQueueError({ reset }: { reset: () => void }) {
  const { t } = useI18n()
  const router = useRouter()
  return (
    <div role="alert" className="space-y-3 rounded-xl border border-destructive/40 bg-card p-6">
      <h2 className="font-semibold">{t('adminPage.queueErrorTitle')}</h2>
      <p className="text-sm text-muted-foreground">{t('adminPage.queueErrorHint')}</p>
      <Button onClick={() => {
        router.refresh()
        reset()
      }} variant="outline">{t('adminPage.queueRetry')}</Button>
    </div>
  )
}
