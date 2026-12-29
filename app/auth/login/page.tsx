'use client'

import type { FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AuthError, AuthSubmit, EmailField, PasswordField } from '@/components/auth/auth-fields'
import { AccountHeading, PollarOption } from '@/components/auth/auth-methods'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useI18n } from '@/lib/i18n/provider'
import { AuthSplitShell } from '@/components/auth/auth-split-shell'

export default function LoginPage() {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (error?.code === 'invalid_credentials') {
        setError(t('auth.invalidLogin'))
        return
      }
      if (error?.code === 'email_not_confirmed') {
        setError(t('auth.unconfirmed'))
        return
      }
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
      <AccountHeading />
      <PollarOption />
      <form onSubmit={handleLogin} className="space-y-5">
        <EmailField value={email} onChange={setEmail} />
        <PasswordField label={t('auth.password')} value={password} onChange={setPassword} current>
          <Link href="/auth/forgot-password" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
            {t('auth.forgotPassword')}
          </Link>
        </PasswordField>
        <AuthError error={error} />
        <AuthSubmit busy={isLoading}>{isLoading ? t('auth.signingIn') : t('auth.signIn')}</AuthSubmit>
      </form>
    </AuthSplitShell>
  )
}
