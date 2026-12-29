'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { WalletStatusCard } from '@/components/wallet/wallet-status-card'
import { SettingsAccountCard } from './settings-account-card'
import { SettingsProfileForm, type ProfileFormState } from './settings-profile-form'
import { SettingsStakeCard } from './settings-stake-card'
import { createClient } from '@/lib/supabase/client'
import { visibleAccountEmail } from '@/lib/profile/account-email'
import { useI18n } from '@/lib/i18n/provider'
import { toast } from 'sonner'
import { PollarProfileWalletProvisioner } from './pollar-profile-wallet-provisioner'

type SettingsPageContentProps = {
  userId: string
  email: string
  userType: string
  initialForm: ProfileFormState
  initialStake: string
}

export function SettingsPageContent({
  userId,
  email,
  userType,
  initialForm,
  initialStake,
}: SettingsPageContentProps) {
  const router = useRouter()
  const supabase = createClient()
  const { t } = useI18n()
  const [formData, setFormData] = useState(initialForm)
  const [stakeAmount, setStakeAmount] = useState(initialStake)
  const [isSaving, setIsSaving] = useState(false)
  const [isSavingStake, setIsSavingStake] = useState(false)

  const shownEmail = visibleAccountEmail(email)
  const displayName =
    formData.full_name.trim() || (shownEmail ? shownEmail.split('@')[0] : '') || t('nav.account')

  const handleSaveStake = async () => {
    const amount = Number(stakeAmount)
    if (!Number.isFinite(amount) || amount < 0) {
      toast.error(t('settings.stakeInvalid'))
      return
    }
    setIsSavingStake(true)
    try {
      const response = await fetch('/api/reputation/stake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount }),
      })
      const result = (await response.json()) as { stakeAmount?: number; error?: string }
      if (!response.ok) throw new Error(result.error || t('settings.stakeUpdateFailed'))
      setStakeAmount(String(Number(result.stakeAmount ?? 0)))
      toast.success(t('settings.stakeSuccess'))
    } catch (error) {
      console.error(error)
      toast.error(t('settings.stakeError'))
    } finally {
      setIsSavingStake(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          contact_name: formData.full_name,
          company_name: formData.company_name,
          phone: formData.phone,
          address: formData.address,
          bio: formData.bio,
          country: formData.country || null,
          sector: formData.sector || null,
          avatar_url: formData.avatar_url.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)
      if (error) throw error
      window.dispatchEvent(new CustomEvent('mercato:profile-updated'))
      toast.success(t('settings.profileSuccess'))
    } catch (error) {
      console.error(error)
      toast.error(t('settings.profileError'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <header className="mb-8 sm:mb-10">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
          <ArrowLeft size={16} aria-hidden />{t('settings.backDashboard')}
        </Link>
        <h1 className="market-heading mt-6">{t('settings.hubLabel')}</h1>
      </header>

      <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,34%)] lg:gap-12 xl:gap-20">
        <section className="min-w-0">
          <h2 className="workspace-heading">{t('settings.sectionProfile')}</h2>
          <p className="mb-6 mt-2 text-muted-foreground">{t('settings.sectionProfileDesc')}</p>
          <SettingsProfileForm
            userId={userId}
            displayName={displayName}
            userType={userType}
            formData={formData}
            onChange={(patch) => setFormData((prev) => ({ ...prev, ...patch }))}
            isSaving={isSaving}
            onSubmit={handleSubmit}
            onCancel={() => router.push('/dashboard')}
          />
        </section>

        <aside className="min-w-0 space-y-5">
          <SettingsAccountCard email={email} userType={userType} displayName={displayName} companyName={formData.company_name} />
          <WalletStatusCard compact />
          <SettingsStakeCard
            stakeAmount={stakeAmount}
            onStakeChange={setStakeAmount}
            isSaving={isSavingStake}
            onSave={handleSaveStake}
          />

          <PollarProfileWalletProvisioner
            userId={userId}
            userType={userType}
          />
        </aside>
      </div>
    </>
  )
}
