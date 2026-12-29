'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePollarSession } from '@/providers/pollar-provider'
import { useI18n } from '@/lib/i18n/provider'

export function PollarWalletSetup() {
  const {
    messages: { walletStatus: copy },
  } = useI18n()
  const { provisionWallet, walletSetupStatus: status, openLoginModal } = usePollarSession()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const waiting = busy || status === 'provisioning' || status === 'restoring' || status === 'ready'
  const retry = failed || status === 'failed'

  async function setup() {
    if (waiting) return
    if (status === 'signed_out') return openLoginModal()
    setBusy(true)
    setFailed(false)
    try {
      await provisionWallet()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3 rounded-2xl bg-mist p-4 dark:bg-muted">
      <p className="text-sm text-muted-foreground">{copy.setupHint}</p>
      {retry && !waiting && (
        <p role="alert" className="text-sm text-destructive">
          {copy.setupError}
        </p>
      )}
      <Button
        type="button"
        className="h-auto min-h-12 w-full whitespace-normal"
        onClick={setup}
        disabled={waiting}
        aria-busy={waiting}
        aria-live="polite"
      >
        {waiting && <Loader2 className="animate-spin" aria-hidden />}
        {status === 'signed_out'
          ? copy.signInPollar
          : status === 'restoring'
            ? copy.restoringPollar
            : waiting
              ? copy.creatingPollar
              : retry
                ? copy.retryWallet
                : copy.createPollar}
      </Button>
    </div>
  )
}
