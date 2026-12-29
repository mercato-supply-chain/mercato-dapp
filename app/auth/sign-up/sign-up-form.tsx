'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Store } from 'lucide-react'
import { AuthError, AuthSubmit, EmailField, PasswordField, useNewPassword } from '@/components/auth/auth-fields'
import { AccountHeading, PollarOption, StellarOption } from '@/components/auth/auth-methods'
import { useRouter } from 'next/navigation'
import { useI18n } from '@/lib/i18n/provider'
import { AuthSplitShell } from '@/components/auth/auth-split-shell'
import type { ReferralSupplier } from '@/app/api/referral/route'
import type { ResolvedInvite } from '@/app/api/referral/invite/route'

export function SignUpForm({
  refCode,
  inviteToken,
}: {
  refCode: string | null
  inviteToken: string | null
}) {
  const { t } = useI18n()
  const [referral, setReferral] = useState<ReferralSupplier | null>(null)
  const [invite, setInvite] = useState<ResolvedInvite | null>(null)
  const [email, setEmail] = useState('')
  const { password, first, confirmation, validate } = useNewPassword()
  const [fullName, setFullName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  useEffect(() => {
    if (!refCode) return
    fetch(`/api/referral?code=${encodeURIComponent(refCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ReferralSupplier | null) => {
        if (data?.id) {
          setReferral(data)
          document.cookie = `mercato-referral=${data.id}; path=/; max-age=86400; samesite=lax`
        }
      })
      .catch(() => {})
  }, [refCode])

  useEffect(() => {
    if (!inviteToken) return
    fetch(`/api/referral/invite?token=${encodeURIComponent(inviteToken)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ResolvedInvite | null) => {
        if (data?.supplierCompanyId) {
          setInvite(data)
          setReferral({
            id: data.supplierCompanyId,
            company_name: data.companyName ?? 'Supplier',
          })
          document.cookie = `mercato-invite=${encodeURIComponent(inviteToken)}; path=/; max-age=86400; samesite=lax`
          document.cookie = `mercato-referral=${data.supplierCompanyId}; path=/; max-age=86400; samesite=lax`
        }
      })
      .catch(() => {})
  }, [inviteToken])

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!validate()) return
    const supabase = createClient()
    setIsLoading(true)

    try {
      if (inviteToken) {
        void fetch('/api/referral/invite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: inviteToken, event: 'signup_started' }),
        }).catch(() => {})
      }

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ||
            `${window.location.origin}/dashboard`,
          data: {
            full_name: fullName,
            company_name: companyName,
            ...(invite
              ? {
                  referred_by_supplier_id: invite.supplierCompanyId,
                  referral_invitation_id: invite.invitationId,
                }
              : {}),
            ...(referral && !invite ? { referred_by_supplier_id: referral.id } : {}),
          },
        },
      })
      if (error) throw error
      router.push('/auth/sign-up-success')
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : t('auth.genericError'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthSplitShell asideTitle={t('auth.signUpAsideTitle')} asideBody={t('auth.signUpAsideBody')}>
      <AccountHeading signup />
      {referral && (
        <p role="status" className="mb-5 flex items-center gap-3 rounded-xl bg-mist p-4 text-sm font-medium text-primary dark:bg-primary/10">
          <Store size={18} className="shrink-0" aria-hidden />
          {t('referral.onboarding.referredByBanner', { company: referral.company_name ?? t('auth.roleSupplier') })}
        </p>
      )}
      <PollarOption signup />
      <form onSubmit={handleSignUp} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="fullName">{t('auth.fullName')}</Label>
            <Input id="fullName" name="fullName" autoComplete="name" required value={fullName}
              onChange={(e) => setFullName(e.target.value)} className="h-12 rounded-xl px-4" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="companyName">{t('auth.companyName')}</Label>
            <Input id="companyName" name="companyName" autoComplete="organization" required value={companyName}
              onChange={(e) => setCompanyName(e.target.value)} className="h-12 rounded-xl px-4" />
          </div>
        </div>
        <EmailField value={email} onChange={setEmail} />
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField label={t('auth.password')} {...first} />
          <PasswordField label={t('auth.confirmPassword')} {...confirmation} confirm />
        </div>
        <AuthError error={error} />
        <AuthSubmit busy={isLoading}>{isLoading ? t('auth.creatingAccount') : t('auth.createAccount')}</AuthSubmit>
      </form>
      <StellarOption />
    </AuthSplitShell>
  )
}
