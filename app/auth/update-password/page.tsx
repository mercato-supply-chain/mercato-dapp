'use client'

import type { FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { AuthHeading, AuthSplitShell } from '@/components/auth/auth-split-shell'
import { AuthError, AuthSubmit, PasswordField, useNewPassword } from '@/components/auth/auth-fields'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useI18n } from '@/lib/i18n/provider'

export default function UpdatePasswordPage() {
  const { t } = useI18n()
  const { password, first, confirmation, validate } = useNewPassword()
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isReady, setIsReady] = useState(false)
  const [hasSession, setHasSession] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'INITIAL_SESSION' && session)) {
        setHasSession(Boolean(session))
        setIsReady(true)
      }
    })

    void supabase.auth.getSession().then(({ data: { session } }) => {
      setHasSession(Boolean(session))
      setIsReady(true)
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!validate()) return
    const supabase = createClient()
    setIsLoading(true)

    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      router.push('/dashboard')
      router.refresh()
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : t('auth.genericError'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthSplitShell asideTitle={t('auth.loginAsideTitle')} asideBody={t('auth.loginAsideBody')}>
      {!isReady ? (
        <p role="status">{t('auth.checkingResetSession')}</p>
      ) : !hasSession ? (
        <>
          <AuthHeading title={t('auth.forgotPasswordTitle')}>{t('auth.resetLinkInvalid')}</AuthHeading>
          <Link href="/auth/forgot-password" className="market-action w-full">{t('auth.requestNewResetLink')}</Link>
          <Link href="/auth/login" className="mt-6 block text-center text-sm font-medium text-primary hover:underline">{t('auth.backToLogin')}</Link>
        </>
      ) : (
        <>
          <AuthHeading title={t('auth.updatePasswordTitle')}>{t('auth.updatePasswordDescription')}</AuthHeading>
          <form onSubmit={handleUpdate} className="space-y-5">
            <PasswordField label={t('auth.newPassword')} {...first} />
            <PasswordField label={t('auth.confirmPassword')} {...confirmation} confirm />
            <AuthError error={error} />
            <AuthSubmit busy={isLoading}>{isLoading ? t('auth.updatingPassword') : t('auth.updatePassword')}</AuthSubmit>
          </form>
        </>
      )}
    </AuthSplitShell>
  )
}
