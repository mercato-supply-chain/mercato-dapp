'use client'

import { useRef, useState } from 'react'
import { useWallet } from '@/hooks/use-wallet'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import type { Deal } from '@/lib/types'

export interface AdminSettleSupplierActionProps {
  deal: Deal
  fetchDeal: () => Promise<Deal | null>
  onDealUpdate: (deal: Deal) => void
}

export function AdminSettleSupplierAction({
  deal,
  fetchDeal,
  onDealUpdate,
}: AdminSettleSupplierActionProps) {
  const [isSettling, setIsSettling] = useState(false)
  const { walletInfo, provider, handleConnect } = useWallet()
  const settlingLockRef = useRef(false)

  if (deal.rwaLifecycle !== 'ready_to_settle') return null

  const settleSupplier = async () => {
    if (!deal.rwaAssetId || settlingLockRef.current) return
    settlingLockRef.current = true
    setIsSettling(true)
    try {
      const key = `mercato:settlement:${deal.rwaAssetId}`
      let txHash = sessionStorage.getItem(key)
      if (!txHash) {
        if (!walletInfo?.address) return handleConnect()
        if (provider !== 'stellar-wallets-kit') throw new Error('Connect an external Stellar wallet')
        const prepared = await fetch('/api/rwa/settlements/supplier/prepare', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ assetId: deal.rwaAssetId }),
        })
        const { unsignedXdr, signer, message } = await prepared.json()
        if (!prepared.ok) throw new Error(message ?? 'Settlement could not be prepared')
        if (walletInfo.address !== signer) throw new Error('Connect the registry admin wallet')
        const [{ signTransaction }, { submitSignedTransaction }] = await Promise.all([
          import('@/lib/trustless/wallet-kit'), import('@/lib/stellar-submit'),
        ])
        const signed = await signTransaction({ unsignedTransaction: unsignedXdr, address: signer })
        const result = await submitSignedTransaction(signed)
        if (!result.successful || !result.hash) throw new Error('Settlement was not confirmed')
        txHash = result.hash
        sessionStorage.setItem(key, txHash)
      }
      const response = await fetch('/api/rwa/settlements/supplier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetId: deal.rwaAssetId, txHash }),
      })
      const body = await response.json()
      if (!response.ok) {
        throw new Error(body.message ?? 'Supplier settlement is not ready')
      }
      sessionStorage.removeItem(key)
      const updated = await fetchDeal()
      if (updated) onDealUpdate(updated)
      toast.success('Supplier settlement recorded.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Supplier settlement failed')
    } finally {
      settlingLockRef.current = false
      setIsSettling(false)
    }
  }

  return (
    <Button type="button" onClick={() => void settleSupplier()} disabled={isSettling}>
      {isSettling ? 'Settling supplier…' : 'Settle supplier'}
    </Button>
  )
}
