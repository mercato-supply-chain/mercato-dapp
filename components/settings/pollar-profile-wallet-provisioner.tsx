'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, RefreshCw, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePollarSession } from '@/providers/pollar-provider'
import { useI18n } from '@/lib/i18n/provider'
import { createClient } from '@/lib/supabase/client'
import {
  getEmbeddedWalletId,
  getEmbeddedWalletStatus,
  loadStoredWallet,
  saveStoredWallet,
} from '@/lib/mercato-wallet'

type ProvisionerProps = {
  userId: string
  userType: 'pyme' | 'supplier' | 'investor' | string
  handoff?: boolean
}

const markerPrefix = 'mercato:pollar-profile-wallet-needed:'

export function markPollarProfileWalletProvisionNeeded(userId: string) {
  try {
    window.localStorage.setItem(`${markerPrefix}${userId}`, '1')
  } catch {
    // The handoff marker is optional when browser storage is disabled.
  }
}

function clearPollarProfileWalletProvisionNeeded(userId: string) {
  try {
    window.localStorage.removeItem(`${markerPrefix}${userId}`)
  } catch {
    // The handoff marker is optional when browser storage is disabled.
  }
}

export function PollarProfileWalletProvisioner({ userId, userType, handoff = false }: ProvisionerProps) {
  const supabase = createClient()
  const pollar = usePollarSession()
  const {
    messages: { walletStatus: copy },
  } = useI18n()
  const { isAuthenticated, verified, walletAddress, provisionWallet, walletSetupStatus } = pollar
  const [status, setStatus] = useState<'idle' | 'pending' | 'ready' | 'failed' | 'skipped'>('idle')
  const [message, setMessage] = useState('')
  const startedRef = useRef(false)
  const markerKey = `${markerPrefix}${userId}`

  const shouldRun = useCallback(() => {
    if (handoff) return true
    try {
      return window.localStorage.getItem(markerKey) === '1'
    } catch {
      return false
    }
  }, [handoff, markerKey])

  const syncWallet = useCallback(
    async (address: string) => {
      const walletStatus = pollar.wallet ? getEmbeddedWalletStatus(pollar.wallet) : 'pending'

      const { error } = await supabase
        .from('profiles')
        .update({
          address,
          stellar_public_key: address,
          wallet_provider: 'pollar',
          pollar_wallet_id: getEmbeddedWalletId(pollar.session),
          wallet_status: walletStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)

      if (error) throw error

      saveStoredWallet({
        provider: 'pollar',
        publicKey: address,
        walletId: getEmbeddedWalletId(pollar.session),
        isEmbedded: true,
        status: walletStatus,
        walletName: 'Pollar',
      })
      window.dispatchEvent(new CustomEvent('mercato:profile-updated'))
    },
    [pollar.session, pollar.wallet, supabase, userId],
  )

  const provision = useCallback(async () => {
    if (startedRef.current || !shouldRun()) return
    if (userType !== 'pyme' && userType !== 'supplier') {
      clearPollarProfileWalletProvisionNeeded(userId)
      return
    }
    // A walletless email account can continue without a Pollar session.
    if (!isAuthenticated) {
      setStatus('idle')
      return
    }
    if (!verified || walletSetupStatus === 'provisioning') {
      setStatus('pending')
      return
    }
    startedRef.current = true
    try {
      const stored = loadStoredWallet()
      if (stored?.provider === 'stellar-wallets-kit') {
        clearPollarProfileWalletProvisionNeeded(userId)
        setStatus('skipped')
        return
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('address, stellar_public_key, wallet_provider')
        .eq('id', userId)
        .maybeSingle()

      if (error || !profile) throw new Error(copy.setupError)
      if (profile.wallet_provider === 'stellar-wallets-kit') {
        clearPollarProfileWalletProvisionNeeded(userId)
        setStatus('skipped')
        return
      }

      if (profile?.address?.trim() || profile?.stellar_public_key?.trim()) {
        clearPollarProfileWalletProvisionNeeded(userId)
        setStatus('skipped')
        return
      }

      setStatus('pending')
      const address = walletAddress || (await provisionWallet()).address
      if (!address) throw new Error(copy.setupError)
      await syncWallet(address)
      clearPollarProfileWalletProvisionNeeded(userId)
      setStatus('ready')
    } catch (error) {
      setStatus('failed')
      setMessage(error instanceof Error ? error.message : copy.setupError)
      startedRef.current = false
    }
  }, [
    copy.setupError,
    isAuthenticated,
    verified,
    walletSetupStatus,
    walletAddress,
    provisionWallet,
    shouldRun,
    supabase,
    syncWallet,
    userId,
    userType,
  ])

  useEffect(() => {
    if (status === 'failed' || status === 'ready' || status === 'skipped') return
    void provision()
  }, [status, provision])

  if (status === 'idle' || status === 'skipped') return null

  return (
    <div className="rounded-xl border border-border/70 bg-card p-4 text-sm">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary">
          <Wallet className="h-4 w-4" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          {status === 'pending' && (
            <div className="flex items-center gap-2 font-medium">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              <span>{verified ? copy.creatingPollar : copy.restoringPollar}</span>
            </div>
          )}
          {status === 'ready' && <p className="font-medium">{copy.setupReady}</p>}
          {status === 'failed' && (
            <div>
              <p className="font-medium text-destructive">{copy.setupError}</p>
              <p className="mt-1 text-muted-foreground">{message}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3 rounded-full"
                onClick={() => void provision()}
              >
                <RefreshCw className="mr-2 h-3.5 w-3.5" aria-hidden />
                {copy.retryWallet}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
