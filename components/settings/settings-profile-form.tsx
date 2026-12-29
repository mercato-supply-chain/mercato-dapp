'use client'

import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ProfileFields, type ProfileDetails } from './profile-fields'
import { useI18n } from '@/lib/i18n/provider'
import { STELLAR_ADDRESS_INPUT_PROPS } from '@/lib/stellar/address-input'
import { SettingsAvatarUpload } from './settings-avatar-upload'

export type ProfileFormState = ProfileDetails & {
  address: string
  avatar_url: string
}

type SettingsProfileFormProps = {
  userId: string
  displayName: string
  userType: string
  formData: ProfileFormState
  onChange: (patch: Partial<ProfileFormState>) => void
  isSaving: boolean
  onSubmit: (e: React.FormEvent) => void
  onCancel: () => void
}

export function SettingsProfileForm({
  userId,
  displayName,
  userType,
  formData,
  onChange,
  isSaving,
  onSubmit,
  onCancel,
}: SettingsProfileFormProps) {
  const { t } = useI18n()

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <SettingsAvatarUpload
        userId={userId}
        displayName={displayName}
        userType={userType}
        value={formData.avatar_url || null}
        onChange={(url) => onChange({ avatar_url: url ?? '' })}
      />

      <ProfileFields userType={userType} value={formData} onChange={onChange} />

      <div className="space-y-2">
        <Label htmlFor="address">{t('settings.walletAddressLabel')}</Label>
        <Input id="address" value={formData.address} onChange={(e) => onChange({ address: e.target.value })}
          placeholder={t('settings.walletAddressPlaceholder')} className="h-12 rounded-xl px-4 font-mono"
          aria-describedby="address-hint" {...STELLAR_ADDRESS_INPUT_PROPS} />
        <p id="address-hint" className="text-sm text-muted-foreground">{t('settings.walletAddressHint')}</p>
      </div>

      {userType === 'supplier' && (
        <p className="rounded-xl bg-mist p-4 text-sm text-muted-foreground dark:bg-muted">
          <Link href="/dashboard/supplier-profile" className="font-medium text-primary underline underline-offset-4">
            {t('settings.supplierNotice')}
          </Link>
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-border/60 pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" className="h-12 rounded-full px-6" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={isSaving} className="h-12 rounded-full px-6">
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              {t('common.saving')}
            </>
          ) : (
            t('settings.saveChanges')
          )}
        </Button>
      </div>
    </form>
  )
}
