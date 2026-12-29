'use client'

import { useMemo, useState, useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Check, Loader2, Package, Store, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { OnboardingNextActions } from './onboarding-next-actions'
import { ProfileFields, type ProfileDetails } from './profile-fields'
import { WalletStatusCard } from '@/components/wallet/wallet-status-card'
import { visibleAccountEmail } from '@/lib/profile/account-email'
import {
  type OnboardingStepId,
  type OnboardingUserType,
  OnboardingStepIds,
  resolveResumeStep,
  sanitizePersistedState,
  scopedStorageKey,
} from '@/lib/profile/onboarding'
import { createClient } from '@/lib/supabase/client'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { ReferralSupplier } from '@/app/api/referral/route'
import type { ResolvedInvite } from '@/app/api/referral/invite/route'
import {
  markPollarProfileWalletProvisionNeeded,
  PollarProfileWalletProvisioner,
} from '@/components/settings/pollar-profile-wallet-provisioner'

type SettingsOnboardingProps = {
  userId: string
  email: string
  initialForm: ProfileDetails
}

export function SettingsOnboarding({ userId, email, initialForm }: SettingsOnboardingProps) {
  const supabase = useMemo(() => createClient(), [])
  const { t, messages } = useI18n()

  const [step, setStep] = useState<OnboardingStepId>('role')
  const [userType, setUserType] = useState<OnboardingUserType | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [referral, setReferral] = useState<ReferralSupplier | null>(null)
  const [referralInput, setReferralInput] = useState('')
  const referralField = useRef<HTMLInputElement>(null)
  const [referralInputError, setReferralInputError] = useState(false)
  const [isResolvingReferral, setIsResolvingReferral] = useState(false)
  const [form, setForm] = useState<ProfileDetails>(initialForm)
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileDetails, string>>>({})
  const heading = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef<OnboardingStepId>(step)
  const copy = messages.settings.onboarding
  const [restoredUser, setRestoredUser] = useState<string | null>(null)

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(scopedStorageKey(userId))
      const saved = sanitizePersistedState(raw && JSON.parse(raw))
      setStep(resolveResumeStep(saved))
      setUserType(saved?.userType ?? null)
      setReferralInput(saved?.referralCode ?? '')
    } catch {
      // Storage is optional for onboarding.
    }
    setRestoredUser(userId)
  }, [userId])

  useEffect(() => {
    if (restoredUser !== userId) return
    const key = scopedStorageKey(userId)
    try {
      if (step === 'completion') sessionStorage.removeItem(key)
      else sessionStorage.setItem(key, JSON.stringify({ step, userType, referralCode: referralInput }))
    } catch {
      // The profile can still be saved when session storage is disabled.
    }
  }, [step, userId, userType, referralInput, restoredUser])

  useEffect(() => {
    if (previousStep.current === step) return
    previousStep.current = step
    heading.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [step])

  const [inviteAttribution, setInviteAttribution] = useState<ResolvedInvite | null>(null)
  const [inviteResolveState, setInviteResolveState] = useState<'idle' | 'pending' | 'done'>('idle')

  useEffect(() => {
    const inviteMatch = document.cookie.match(/(?:^|;\s*)mercato-invite=([^;]+)/)
    const inviteToken = inviteMatch ? decodeURIComponent(inviteMatch[1]) : null
    if (inviteToken) {
      setInviteResolveState('pending')
      fetch(`/api/referral/invite?token=${encodeURIComponent(inviteToken)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: ResolvedInvite | null) => {
          if (data?.invitationId && data.supplierCompanyId) {
            setInviteAttribution(data)
            setReferral({
              id: data.supplierCompanyId,
              company_name: data.companyName ?? 'Supplier',
            })
          }
        })
        .catch(() => {})
        .finally(() => setInviteResolveState('done'))
      return
    }

    const match = document.cookie.match(/(?:^|;\s*)mercato-referral=([^;]+)/)
    const referralId = match ? decodeURIComponent(match[1]) : null
    if (!referralId) {
      setInviteResolveState('done')
      return
    }
    setInviteResolveState('pending')
    fetch(`/api/referral?code=${encodeURIComponent(referralId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ReferralSupplier | null) => { if (data?.id) setReferral(data) })
      .catch(() => {})
      .finally(() => setInviteResolveState('done'))
  }, [])

  const handleResolveReferralInput = async () => {
    const code = referralInput.trim()
    if (!code || isResolvingReferral) return
    setIsResolvingReferral(true)
    setReferralInputError(false)
    try {
      const res = await fetch(`/api/referral?code=${encodeURIComponent(code)}`)
      const data: ReferralSupplier | null = res.ok ? await res.json() : null
      if (code !== referralField.current?.value.trim()) return
      if (data?.id) {
        setReferral(data)
        setReferralInputError(false)
      } else {
        setReferralInputError(true)
      }
    } catch {
      setReferralInputError(true)
    } finally {
      setIsResolvingReferral(false)
    }
  }

  const stepIndex = OnboardingStepIds.indexOf(step)
  const shownEmail = visibleAccountEmail(email)
  const roles: {
    value: OnboardingUserType
    label: string
    hint: string
    Icon: typeof Package
  }[] = [
    { value: 'pyme', label: t('dashboard.roles.pyme'), hint: t('settings.onboarding.roleDetail.pyme'), Icon: Package },
    { value: 'investor', label: t('auth.roleInvestor'), hint: t('settings.onboarding.roleDetail.investor'), Icon: TrendingUp },
    { value: 'supplier', label: t('auth.roleSupplier'), hint: t('settings.onboarding.roleDetail.supplier'), Icon: Store },
  ]

  const validateProfile = () => {
    const invalid: typeof errors = {}
    if (!form.full_name.trim()) invalid.full_name = copy.fullNameRequired
    if (userType !== 'investor') {
      if (!form.company_name.trim()) invalid.company_name = copy.companyRequired
      if (!form.country) invalid.country = copy.countryRequired
      if (!form.sector) invalid.sector = copy.sectorRequired
    }
    setErrors(invalid)
    if (!Object.keys(invalid).length) return true
    requestAnimationFrame(() => document.querySelector<HTMLElement>('#onboarding-profile [aria-invalid="true"]')?.focus())
    return false
  }

  const saveProfile = async () => {
    if (!userType) return false
    setIsSaving(true)
    try {
      const attribution =
        userType === 'pyme'
          ? inviteAttribution
            ? {
                referred_by_supplier_id: inviteAttribution.supplierCompanyId,
                referral_invitation_id: inviteAttribution.invitationId,
              }
            : referral
              ? { referred_by_supplier_id: referral.id }
              : {}
          : {}

      const { error } = await supabase
        .from('profiles')
        .update({
          user_type: userType,
          full_name: form.full_name.trim(),
          contact_name: form.full_name.trim(),
          company_name: form.company_name.trim() || null,
          phone: form.phone.trim() || null,
          country: form.country || null,
          sector: form.sector || null,
          bio: form.bio.trim() || null,
          updated_at: new Date().toISOString(),
          ...attribution,
        })
        .eq('id', userId)

      if (error) throw error

      if (userType === 'pyme' || userType === 'supplier') {
        markPollarProfileWalletProvisionNeeded(userId)
      }

      return true
    } catch (err) {
      console.error(err)
      toast.error(t('settings.profileError'))
      return false
    } finally {
      setIsSaving(false)
    }
  }

  const handleContinueFromRole = () => {
    if (!userType) {
      toast.error(t('settings.onboarding.roleRequired'))
      return
    }
    setStep('profile')
  }

  const handleFinish = async () => {
    if (isSaving || (userType === 'pyme' && (inviteResolveState !== 'done' || isResolvingReferral))) {
      return
    }
    if (!validateProfile()) return
    const ok = await saveProfile()
    if (!ok) return
    if (referral && userType === 'pyme') {
      document.cookie = 'mercato-invite=; path=/; max-age=0; samesite=lax'
      document.cookie = 'mercato-referral=; path=/; max-age=0; samesite=lax'
      fetch('/api/referral/milestone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ milestone: 'onboarding_completed' }),
      }).catch(() => {})
    }
    window.dispatchEvent(new CustomEvent('mercato:profile-updated'))
    setStep('completion')
  }

  const currentRole = roles.find((role) => role.value === userType)
  const resolving = userType === 'pyme' && (inviteResolveState !== 'done' || isResolvingReferral)
  return (
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-16 lg:pt-6">
      <aside className="min-w-0">
        <p className="text-xl font-semibold tracking-tight text-pine dark:text-foreground">{copy.title}</p>
        <p className="mt-1.5 break-words text-sm text-muted-foreground">{shownEmail ?? messages.settings.embeddedSignIn}</p>
        <ol aria-label={copy.progressLabel} className="mt-5 flex items-start gap-2 lg:mt-9 lg:flex-col lg:gap-0">
          {[copy.stepRole, copy.stepProfile, copy.stepDone].map((label, index) => {
            const active = stepIndex === index
            const complete = index < stepIndex || step === 'completion'
            return (
              <li key={label} aria-current={active ? 'step' : undefined}
                className="relative flex flex-1 flex-col gap-2 lg:w-full lg:flex-row lg:items-start lg:gap-4 lg:pb-9">
                {index < 2 && (
                  <span aria-hidden className={cn('absolute left-10 right-0 top-4 h-px lg:bottom-2 lg:left-4 lg:top-10 lg:h-auto lg:w-px',
                    complete ? 'bg-primary' : 'bg-border')} />
                )}
                <span aria-hidden className={cn('grid size-8 shrink-0 place-items-center rounded-full border text-sm font-medium',
                  active || complete ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground')}>
                  {complete ? <Check size={16} /> : index + 1}
                </span>
                <span className={cn('text-xs sm:text-sm lg:pt-1.5', active ? 'font-semibold text-primary' : 'text-muted-foreground')}>
                  {label}
                  {index === 0 && step !== 'role' && <span className="mt-1 hidden font-medium text-foreground lg:block">{currentRole?.label}</span>}
                </span>
              </li>
            )
          })}
        </ol>
      </aside>

      <section className="min-w-0">
        {step === 'completion' && (
          <div className="mb-6 grid size-14 place-items-center rounded-full bg-mist text-primary dark:bg-primary/10">
            <Check size={28} aria-hidden />
          </div>
        )}
        <h1 ref={heading} tabIndex={-1} className="market-heading outline-none">
          {step === 'role' ? copy.roleHeading : step === 'profile' ? copy.profileHeading : copy.doneTitle}
        </h1>
        <p className="mt-3 max-w-xl text-pretty leading-relaxed text-muted-foreground">
          {step === 'role' ? copy.roleDescription : step === 'profile' && userType ? copy.profileHint[userType] : copy.doneDescription}
        </p>

        {step === 'role' && (
          <form className="mt-7" onSubmit={(event) => { event.preventDefault(); handleContinueFromRole() }}>
            <fieldset className="space-y-3">
              <legend className="sr-only">{copy.stepRole}</legend>
              {roles.map(({ value, label, hint, Icon }) => (
                <label key={value} className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 sm:gap-5 sm:p-5',
                  userType === value ? 'border-primary bg-mist ring-1 ring-inset ring-primary dark:bg-primary/10' : 'hover:border-primary/60',
                )}>
                  <Icon size={24} className="shrink-0 text-primary" aria-hidden />
                  <span className="flex-1">
                    <span className="font-semibold tracking-tight">{label}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{hint}</span>
                  </span>
                  <input type="radio" name="role" value={value} checked={userType === value}
                    onChange={() => setUserType(value)} className="size-5 shrink-0 accent-evergreen" />
                </label>
              ))}
            </fieldset>
            <div className="mt-7 flex justify-end">
              <Button type="submit" size="lg" className="h-12 w-full sm:w-auto" disabled={!userType}>
                {copy.continue}<ArrowRight aria-hidden />
              </Button>
            </div>
          </form>
        )}

        {step === 'profile' && userType && (
          <>
            <p className="mt-3 text-sm font-medium text-primary lg:hidden">{t('settings.onboarding.selectedRole', { role: currentRole?.label ?? '' })}</p>
            <form id="onboarding-profile" noValidate className="mt-7 space-y-5"
              onSubmit={(event) => { event.preventDefault(); void handleFinish() }}>
              <ProfileFields userType={userType} value={form} onboarding errors={errors} onChange={(patch) => {
                setForm((prev) => ({ ...prev, ...patch }))
                setErrors((prev) => {
                  const next = { ...prev }
                  for (const key of Object.keys(patch) as (keyof ProfileDetails)[]) delete next[key]
                  return next
                })
              }} />

              {userType === 'pyme' && (referral ? (
                <div role="status" className="flex items-center gap-2 rounded-xl bg-mist p-4 text-sm font-medium text-primary dark:bg-primary/10">
                  <Check size={16} className="shrink-0" aria-hidden />
                  {t('referral.onboarding.referredByBanner', { company: referral.company_name ?? messages.auth.roleSupplier })}
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="onb-referral">{t('referral.onboarding.referralCode')}</Label>
                  <div className="flex flex-wrap gap-2">
                    <Input id="onb-referral" ref={referralField} value={referralInput}
                      onChange={(event) => { setReferralInput(event.target.value); setReferralInputError(false) }}
                      onBlur={handleResolveReferralInput} onKeyDown={(event) => {
                        if (event.key === 'Enter') { event.preventDefault(); void handleResolveReferralInput() }
                      }}
                      placeholder={t('referral.onboarding.referralCodePlaceholder')}
                      className="h-12 min-w-0 flex-[1_1_10rem] rounded-xl px-4 aria-invalid:border-red-600"
                      aria-invalid={referralInputError} />
                    <Button type="button" variant="outline" className="h-12 flex-auto sm:flex-none"
                      disabled={!referralInput.trim() || isResolvingReferral} onClick={handleResolveReferralInput}>
                      {isResolvingReferral && <Loader2 className="animate-spin" aria-hidden />}{copy.applyCode}
                    </Button>
                  </div>
                  {referralInputError && <p role="alert" className="text-sm text-red-800 dark:text-red-200">{t('referral.onboarding.referralCodeInvalid')}</p>}
                </div>
              ))}

              {userType === 'supplier' && (
                <p className="rounded-xl bg-mist p-4 text-sm text-muted-foreground dark:bg-muted">{copy.supplierProfileHint}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-5">
                <Button type="button" variant="ghost" className="h-12" disabled={isSaving}
                  onClick={() => { setErrors({}); setStep('role') }}>
                  <ArrowLeft aria-hidden />{copy.back}
                </Button>
                <Button type="submit" className="h-12 px-6" disabled={isSaving || resolving}>
                  {(isSaving || resolving) && <Loader2 className="animate-spin" aria-hidden />}
                  {isSaving ? t('common.saving') : copy.finish}
                </Button>
              </div>
            </form>

            <div className="mt-9">
              <p className="mb-3 text-sm text-muted-foreground">{copy.walletLater}</p>
              <WalletStatusCard compact />
            </div>
          </>
        )}

        {step === 'completion' && userType && (
          <div className="mt-7 space-y-6">
            <PollarProfileWalletProvisioner userId={userId} userType={userType} handoff />
            <OnboardingNextActions userType={userType} />
          </div>
        )}
      </section>
    </div>
  )
}
