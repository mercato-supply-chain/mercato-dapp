'use client'

import { Loader2, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useI18n } from '@/lib/i18n/provider'

type SettingsStakeCardProps = {
  stakeAmount: string
  onStakeChange: (value: string) => void
  isSaving: boolean
  onSave: () => void
}

export function SettingsStakeCard({ stakeAmount, onStakeChange, isSaving, onSave }: SettingsStakeCardProps) {
  const { t } = useI18n()

  return (
    <div className="rounded-2xl border bg-card p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="flex items-center gap-2 font-semibold tracking-tight"><Shield size={16} aria-hidden />{t('settings.trustTitle')}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t('settings.trustDescription')}</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="stake_amount">{t('settings.stakeLabel')}</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="stake_amount"
            className="h-11 min-w-0 rounded-xl"
            aria-describedby="stake-hint"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={stakeAmount}
            onChange={(e) => onStakeChange(e.target.value)}
            placeholder="0"
          />
          <Button type="button" variant="outline" className="h-11 rounded-full sm:shrink-0" onClick={onSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                {t('common.saving')}
              </>
            ) : (
              t('settings.saveStake')
            )}
          </Button>
        </div>
        <p id="stake-hint" className="text-xs leading-relaxed text-muted-foreground">{t('settings.stakeHint')}</p>
      </div>
    </div>
  )
}
