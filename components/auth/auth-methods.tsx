'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Loader2, Wallet, WalletCards } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useWallet } from '@/hooks/use-wallet'
import { useI18n } from '@/lib/i18n/provider'
import { AuthHeading } from './auth-split-shell'
import { AuthError } from './auth-fields'

export function AccountHeading({ signup = false }: { signup?: boolean }) {
  const { t } = useI18n()
  return (
    <AuthHeading title={t(signup ? 'auth.signUpTitle' : 'auth.loginTitle')}>
      {t(signup ? 'auth.hasAccount' : 'auth.noAccount')}{' '}
      <Link className="font-semibold text-primary underline-offset-4 hover:underline" href={signup ? '/auth/login' : '/auth/sign-up'}>
        {t(signup ? 'auth.logIn' : 'nav.signUp')}
      </Link>
    </AuthHeading>
  )
}

export function PollarOption({ signup = false }: { signup?: boolean }) {
  const { t } = useI18n()
  const { connectPollarWallet } = useWallet()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  async function connect() {
    setBusy(true)
    setError(false)
    try {
      await connectPollarWallet()
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="space-y-2.5 text-center">
        <Button type="button" variant="outline" className="h-12 w-full text-[15px]" disabled={busy} onClick={connect}>
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : <WalletCards aria-hidden />}
          {t('auth.continueWithPollar')}
        </Button>
        <p className="text-sm leading-snug text-muted-foreground">{t(signup ? 'auth.pollarSignUpHint' : 'auth.continueWithPollarShort')}</p>
        <AuthError error={error ? t('auth.pollarUnavailable') : null} />
      </div>
      <div className="my-5 flex items-center gap-4 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        {t('auth.orEmail')}
      </div>
    </>
  )
}

export function StellarOption() {
  const { t } = useI18n()
  const { connectExternalWallet, truncatedAddress, isConnected, isEmbedded } = useWallet()
  const [error, setError] = useState(false)
  return (
    <div className="mt-6 flex items-start gap-3 border-t pt-5 text-sm">
      <Wallet className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <div className="space-y-1">
        <button type="button" className="text-left font-semibold text-primary underline-offset-4 hover:underline"
          onClick={() => {
            setError(false)
            void connectExternalWallet().catch(() => setError(true))
          }}>
          {t('wallet.connectStellarMenu')}
        </button>
        {isConnected && !isEmbedded && <span className="ml-2 text-muted-foreground" role="status">{truncatedAddress}</span>}
        <p className="leading-relaxed text-muted-foreground">{t('auth.externalHint')}</p>
        <AuthError error={error ? t('auth.externalError') : null} />
      </div>
    </div>
  )
}
