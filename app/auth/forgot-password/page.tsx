'use client'

import type { FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { AuthHeading, AuthSplitShell } from '@/components/auth/auth-split-shell'
import { AuthError, AuthSubmit, EmailField } from '@/components/auth/auth-fields'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { useI18n } from '@/lib/i18n/provider'

function ForgotPasswordForm() {
  const { t } = useI18n()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(
    searchParams.get('error') === 'reset_link' ? t('auth.resetLinkInvalid') : null,
  )
  const [isLoading, setIsLoading] = useState(false)
  const [emailSent, setEmailSent] = useState(false)

  const handleReset = async (e: FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/update-password`,
      })
      if (error) throw error
      setEmailSent(true)
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : t('auth.genericError'))
    } finally {
      setIsLoading(false)
    }
  }

  if (emailSent) {
    return (
      <div role="status">
        <MailCheck className="mb-5 size-10 text-primary" aria-hidden />
        <AuthHeading title={t('auth.resetEmailSentTitle')}>
          {t('auth.resetEmailSentDescription', { email })}
        </AuthHeading>
        <p className="mb-6 text-sm leading-relaxed text-muted-foreground">{t('auth.resetEmailSentHint')}</p>
        <Link className="market-action w-full" href="/auth/login">{t('auth.backToLogin')}</Link>
        <button className="mt-4 min-h-11 w-full text-sm font-medium text-primary hover:underline" onClick={() => setEmailSent(false)}>
          {t('auth.tryAnotherEmail')}
        </button>
      </div>
    )
  }

  return (
    <>
      <AuthHeading title={t('auth.forgotPasswordTitle')}>{t('auth.forgotPasswordDescription')}</AuthHeading>
      <form onSubmit={handleReset} className="space-y-5">
        <EmailField value={email} onChange={setEmail} disabled={isLoading} />
        <AuthError error={error} />
        <AuthSubmit busy={isLoading}>{isLoading ? t('auth.sendingResetLink') : t('auth.sendResetLink')}</AuthSubmit>
      </form>
      <Link href="/auth/login" className="mt-6 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-primary hover:underline">
        <ArrowLeft size={16} aria-hidden />{t('auth.backToLogin')}
      </Link>
    </>
  )
}

export default function ForgotPasswordPage() {
  const { t } = useI18n()
  return (
    <AuthSplitShell asideTitle={t('auth.loginAsideTitle')} asideBody={t('auth.loginAsideBody')}>
      <Suspense fallback={<p role="status">{t('common.loading')}</p>}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthSplitShell>
  )
}
