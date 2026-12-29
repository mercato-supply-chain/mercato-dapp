'use client'

import * as React from 'react'
import { CheckCircle2, Loader2, Sprout } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NetworkLabel, TransferRoute, VaultTerms } from '@/components/dashboard/treasury-ui'
import { Row } from '@/components/dashboard/vault-ui'
import { intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import { displayToRawAmount, rawToDisplayAmount } from '@/lib/defindex/amounts'
import { getDefindexAssetDecimals } from '@/lib/defindex/client-config'
import { stellarExpertTxUrl } from '@/lib/stellar/explorer'
import { cn } from '@/lib/utils'
import { useDefindex } from '@/hooks/useDefindex'
import { useWallet } from '@/hooks/use-wallet'
import { parseWalletUsdcBalance } from '@/lib/mercato-wallet'

export interface VaultToDealAllocatorProps {
  /** USDC amount needed to fund the deal */
  dealAmount: number
  /** Whether the deal is currently open for funding */
  isFundingOpen: boolean
  /** Disabled when e.g. user is not an investor or deal is already funded */
  disabled?: boolean
  /**
   * Called after a successful vault withdrawal.
   * The caller should use this to refresh wallet balance and then trigger the
   * normal escrow-funding flow.
   */
  onWithdrawComplete?: (withdrawnAmount: number) => void
  className?: string
}

/**
 * VaultToDealAllocator shows the investor their vault balance alongside the
 * deal amount they need to fund, and lets them withdraw USDC from the DeFindex
 * vault directly into their wallet so it can then be used to fund the escrow.
 *
 * After a successful withdrawal the component notifies the parent via
 * `onWithdrawComplete` so it can refresh balances and enable the regular
 * "Fund Deal" button.
 */
export function VaultToDealAllocator({
  dealAmount,
  isFundingOpen,
  disabled,
  onWithdrawComplete,
  className,
}: VaultToDealAllocatorProps) {
  const { locale, messages: { treasury: m } } = useI18n()
  const { walletInfo, isConnected, canSignTransactions, balances } = useWallet()
  const { vaultRawBalance, vaultBalance, vaultMeta, isLoadingBalances, withdrawFromVault, balanceError } = useDefindex()
  const [review, setReview] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState('')
  const [receipt, setReceipt] = React.useState<{ address: string; hash: string } | null>(null)
  const address = walletInfo?.address
  if (!isConnected || !address || !vaultMeta) return null

  const walletBalance = parseWalletUsdcBalance(balances)
  const shortfall = Math.max(0, displayToRawAmount(dealAmount) - displayToRawAmount(walletBalance))
  const amount = rawToDisplayAmount(shortfall)
  const format = (n: number) => n.toLocaleString(intlLocales[locale], { maximumFractionDigits: getDefindexAssetDecimals() }) + ' USDC'
  const identity = [address, vaultMeta.vaultAddress, shortfall].join(':')
  const reviewing = identity === review
  const available = vaultRawBalance || displayToRawAmount(vaultBalance)
  const sufficient = available >= shortfall
  const canWithdraw = !busy && !disabled && isFundingOpen && canSignTransactions && sufficient &&
    !isLoadingBalances && !balanceError && shortfall > 0 && Number.isSafeInteger(shortfall)

  async function withdraw() {
    if (!canWithdraw || !reviewing || !address) return
    setError('')
    setBusy(true)
    try {
      const result = await withdrawFromVault([shortfall]) as { success?: boolean; txHash?: string } | undefined
      if (!result?.success) {
        setError(result?.success === false ? m.failed : m.unknown)
        return
      }
      setReceipt({ address, hash: result.txHash ?? '' })
      setReview(null)
      onWithdrawComplete?.(amount)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : m.unknown)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={cn('space-y-4 rounded-2xl border bg-card p-4 text-sm', className)}>
      <h3 className="flex items-center gap-2 font-semibold"><Sprout className="size-4 text-primary" />{m.vaultCapital}</h3>
      <p className="text-xs leading-relaxed text-muted-foreground">{m.separate}</p>
      <dl className="space-y-2">
        <Row label={m.inVault} value={isLoadingBalances || balanceError ? '—' : format(rawToDisplayAmount(available))} />
        <Row label={m.wallet} value={balances ? format(walletBalance) : '—'} />
        <Row label={m.needed} value={format(dealAmount)} />
      </dl>
      {receipt?.address === address ? (
        <div role="status" className="flex flex-wrap items-center gap-2 text-primary">
          <CheckCircle2 className="size-4" />{m.withdrawn}
          {receipt.hash && <a className="underline" href={stellarExpertTxUrl(receipt.hash)} target="_blank" rel="noreferrer">{m.tx}</a>}
        </div>
      ) : !shortfall ? <p className="text-primary">{m.ready}</p> : (
        <>
          <dl className="space-y-2 border-t pt-3">
            <Row label={m.difference} value={format(amount)} />
            {reviewing && <>
              <Row label={m.network} value={<NetworkLabel />} />
              <VaultTerms fees={vaultMeta.feesBps} />
            </>}
          </dl>
          {reviewing && <>
            <TransferRoute toWallet wallet={address} vault={vaultMeta.vaultAddress} />
            <p className="text-xs text-muted-foreground">{m.signHint}</p>
          </>}
          {error && <p role="alert" className="break-words text-destructive">{error}</p>}
          <Button type="button" className="w-full rounded-full" disabled={!canWithdraw || !balances}
            onClick={() => reviewing ? void withdraw() : setReview(identity)}>
            {busy ? <><Loader2 className="animate-spin" />{m.pending}</> : reviewing ? m.confirmOut : m.reviewOut}
          </Button>
          {reviewing && <Button type="button" className="w-full" variant="ghost" disabled={busy}
            onClick={() => { setReview(null); setError('') }}>{m.cancel}</Button>}
          {!busy && <p className="text-xs text-muted-foreground empty:hidden">
            {balanceError || (!canSignTransactions ? m.signer : isLoadingBalances || !balances ? m.loading : !sufficient ? m.insufficient : '')}
          </p>}
        </>
      )}
    </section>
  )
}
