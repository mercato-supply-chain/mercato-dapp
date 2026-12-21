'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, RefreshCw, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePollarSession } from '@/providers/pollar-provider'
import { usePollarWallet } from '@/hooks/use-pollar-wallet'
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
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(`${markerPrefix}${userId}`, '1')
  }
}

function clearPollarProfileWalletProvisionNeeded(userId: string) {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(`${markerPrefix}${userId}`)
  }
}

export function PollarProfileWalletProvisioner({
  userId,
  userType,
  handoff = false,
}: ProvisionerProps) {
  const supabase = createClient()
  const pollar = usePollarSession()
  const { provisionPollarWallet } = usePollarWallet()
  const [status, setStatus] = useState<'idle' | 'pending' | 'ready' | 'failed' | 'skipped'>('idle')
  const [message, setMessage] = useState('')
  const startedRef = useRef(false)
  const markerKey = `${markerPrefix}${userId}`

  const shouldRun = useCallback(() => {
    if (handoff) return true
    return typeof window !== 'undefined' && window.localStorage.getItem(markerKey) === '1'
  }, [handoff, markerKey])

  const syncWallet = useCallback(async (address: string) => {
    const walletStatus = pollar.wallet
      ? getEmbeddedWalletStatus(pollar.wallet)
      : 'pending'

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
  }, [pollar.session, pollar.wallet, supabase, userId])

  const provision = useCallback(async () => {
    if (!shouldRun()) return
    if (startedRef.current && status === 'pending') return
    startedRef.current = true

    if (userType === 'investor') {
      clearPollarProfileWalletProvisionNeeded(userId)
      setStatus('skipped')
      startedRef.current = false
      return
    }

    try {
      const stored = loadStoredWallet()
      if (stored?.provider === 'stellar-wallets-kit') {
        clearPollarProfileWalletProvisionNeeded(userId)
        setStatus('skipped')
        startedRef.current = false
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('address, stellar_public_key, wallet_provider')
        .eq('id', userId)
        .maybeSingle()

      if (profile?.wallet_provider === 'stellar-wallets-kit') {
        clearPollarProfileWalletProvisionNeeded(userId)
        setStatus('skipped')
        startedRef.current = false
        return
      }

      if (profile?.address?.trim() || profile?.stellar_public_key?.trim()) {
        clearPollarProfileWalletProvisionNeeded(userId)
        setStatus('skipped')
        startedRef.current = false
        return
      }

      if (!pollar.isAuthenticated || !pollar.verified) {
        setStatus('pending')
        setMessage('Waiting for the verified Pollar session.')
        startedRef.current = false
        return
      }

      if (pollar.hasWallet || pollar.walletAddress) {
        await syncWallet(pollar.walletAddress)
        clearPollarProfileWalletProvisionNeeded(userId)
        setStatus('ready')
        startedRef.current = false
        return
      }

      setStatus('pending')
      setMessage('Creating your Pollar wallet…')
      const wallet = await provisionPollarWallet()
      if (!wallet.address) {
        throw new Error('Pollar created the wallet but did not return a Stellar address.')
      }
      await syncWallet(wallet.address)
      clearPollarProfileWalletProvisionNeeded(userId)
      setStatus('ready')
    } catch (error) {
      setStatus('failed')
      setMessage(error instanceof Error ? error.message : 'Wallet setup failed. Please retry.')
    } finally {
      startedRef.current = false
    }
  }, [pollar, provisionPollarWallet, shouldRun, supabase, syncWallet, userId, userType])

  useEffect(() => {
    if (!shouldRun()) return
    void provision()
  }, [pollar.isAuthenticated, pollar.verified, pollar.hasWallet, pollar.walletAddress, provision, shouldRun])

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
              <span>{message || 'Preparing your wallet…'}</span>
            </div>
          )}
          {status === 'ready' && <p className="font-medium">Pollar wallet is ready.</p>}
          {status === 'failed' && (
            <div>
              <p className="font-medium text-destructive">Wallet setup needs attention</p>
              <p className="mt-1 text-muted-foreground">{message}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3 rounded-full"
                onClick={() => void provision()}
              >
                <RefreshCw className="mr-2 h-3.5 w-3.5" aria-hidden />
                Retry
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
