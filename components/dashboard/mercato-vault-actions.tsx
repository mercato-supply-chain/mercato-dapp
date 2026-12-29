'use client'

import { PollarWalletSetup } from '@/components/wallet/pollar-wallet-setup'
import { usePollarSession } from '@/providers/pollar-provider'
import Link from 'next/link'
import { useCallback, useId, useState } from 'react'
import { ArrowRight, CheckCircle2, ExternalLink, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Row, TokenAvatar } from '@/components/dashboard/vault-ui'
import { choiceStyle, NetworkLabel, switchStyle, TransferRoute, VaultTerms } from '@/components/dashboard/treasury-ui'
import { intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import { stellarExpertTxUrl } from '@/lib/stellar/explorer'
import { getPrimarySupplyAsset } from '@/lib/defindex/vault-display'
import { displayToRawAmount, parseVaultInput, vaultInputFromRaw } from '@/lib/defindex/amounts'
import { getDefindexAssetDecimals } from '@/lib/defindex/client-config'
import { projectedEarnings } from '@/lib/defindex/vault-math'
import { VaultAssetTrustlineCard } from '@/components/admin/vault-asset-trustline-card'
import type { MercatoVaultMeta } from '@/hooks/useDefindex'
import type { SendTransactionResponse } from '@defindex/sdk'

type Props = {
  vaultMeta: MercatoVaultMeta | null
  walletBalance: number
  walletRawBalance?: number
  vaultBalance: number
  vaultRawBalance?: number
  canSignTransactions: boolean
  walletAddress: string | undefined
  isLoadingBalances: boolean
  depositToVault: (...args: unknown[]) => Promise<unknown>
  withdrawFromVault: (...args: unknown[]) => Promise<unknown>
  onRefreshBalances?: () => Promise<unknown>
  initialTab?: 'deposit' | 'withdraw'
  enablePollarProvisioning?: boolean
  variant?: 'panel' | 'card'
}

export function MercatoVaultActions(props: Props) {
  const { messages: { treasury: m } } = useI18n()
  // Preserve the typed draft while wallet setup remounts the review form.
  const [depositDraft, setDepositDraft] = useState('')
  if (!props.vaultMeta?.vaultAddress) {
    return <p role="status" className="rounded-2xl border p-5 text-sm text-muted-foreground">{m.noVault}</p>
  }

  // A review belongs to one wallet, contract and entry point.
  return <VaultForm key={[props.walletAddress, props.vaultMeta.vaultAddress, props.initialTab].join(':')}
    {...props} depositDraft={depositDraft} setDepositDraft={setDepositDraft} vaultMeta={props.vaultMeta} />
}

function VaultForm({
  vaultMeta,
  walletBalance,
  walletRawBalance = 0,
  vaultBalance,
  vaultRawBalance = 0,
  canSignTransactions,
  walletAddress,
  isLoadingBalances,
  depositToVault,
  withdrawFromVault,
  onRefreshBalances,
  initialTab = 'deposit',
  variant, enablePollarProvisioning, depositDraft, setDepositDraft,
}: Props & { vaultMeta: MercatoVaultMeta; depositDraft: string; setDepositDraft: (value: string) => void }) {
  const pollar = usePollarSession()
  const { locale, t, messages: { treasury: m } } = useI18n()
  const id = useId()
  const [tab, setTab] = useState(initialTab)
  const [withdrawDraft, setWithdrawDraft] = useState('')
  const [step, setStep] = useState<'edit' | 'review' | 'busy' | 'success'>('edit')
  const [error, setError] = useState('')
  const [hash, setHash] = useState('')
  const refresh = useCallback(() => { void onRefreshBalances?.() }, [onRefreshBalances])
  const deposit = tab === 'deposit'
  const busy = step === 'busy'
  const editing = step === 'edit'
  const supply = getPrimarySupplyAsset(vaultMeta)
  const contract = vaultMeta.assets?.[0]?.address
  const multi = (vaultMeta.assets?.length ?? vaultMeta.assetRows?.length ?? 0) > 1
  const decimals = getDefindexAssetDecimals()
  const available = deposit
    ? walletRawBalance || displayToRawAmount(walletBalance)
    : vaultRawBalance || displayToRawAmount(vaultBalance)
  const needsSetup = deposit && enablePollarProvisioning && !walletAddress && pollar.isAuthenticated && !multi
  const draft = deposit ? depositDraft : withdrawDraft
  const value = draft.trim()
  const raw = parseVaultInput(value, decimals)
  const invalid = !raw
  const problem = isLoadingBalances || needsSetup ? '' : available <= 0 ? m.emptyBalance
    : !value ? '' : invalid ? t('treasury.invalid', { digits: decimals }) : raw > available ? m.over : ''
  const allowed = Boolean(walletAddress && canSignTransactions && !multi && !isLoadingBalances && !invalid && raw <= available)
  const format = (n: number, digits = decimals) => n.toLocaleString(intlLocales[locale], { maximumFractionDigits: digits })
  const amount = invalid ? 0 : raw / 10 ** decimals
  const apy = vaultMeta.apy
  const earnings = projectedEarnings(amount, apy)
  const review = deposit ? m.reviewIn : m.reviewOut
  const setAmount = deposit ? setDepositDraft : setWithdrawDraft

  async function confirm() {
    if (!allowed || step !== 'review') return
    setStep('busy')
    setError('')
    try {
      const send = deposit ? depositToVault : withdrawFromVault
      const result = await send([raw]) as SendTransactionResponse | undefined
      if (result?.success !== true) {
        setError(result?.success === false ? m.failed : m.unknown)
        setStep('review')
        return
      }
      setHash(result.txHash)
      setStep('success')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : m.unknown)
      setStep('review')
    }
  }

  if (step === 'success') {
    return (
      <div role="status" className="space-y-5 rounded-2xl border bg-card p-5 sm:p-6">
        <CheckCircle2 className="size-8 text-primary" />
        <h3 className="workspace-heading">{deposit ? m.deposited : m.withdrawn}</h3>
        <p className="break-all text-2xl font-semibold tabular-nums">{format(amount)} {supply.symbol}</p>
        <NetworkLabel />
        <TransferRoute toWallet={!deposit} wallet={walletAddress} vault={vaultMeta.vaultAddress} symbol={supply.symbol} />
        {hash && <a className="flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
          href={stellarExpertTxUrl(hash)} target="_blank" rel="noreferrer">{m.tx}<ExternalLink className="size-4" /></a>}
        <Button className="h-12 w-full" onClick={() => { setAmount(''); setStep('edit') }}>{m.done}</Button>
      </div>
    )
  }

  return (
    <div className="min-w-0 space-y-5 rounded-2xl border bg-card p-4 sm:p-6">
      {editing ? (
        <Tabs value={tab} onValueChange={v => setTab(v as typeof tab)}>
          <TabsList className={switchStyle} aria-label={m.vault}>
            <TabsTrigger className={choiceStyle} value="deposit">{m.deposit}</TabsTrigger>
            <TabsTrigger className={choiceStyle} value="withdraw">{m.withdraw}</TabsTrigger>
          </TabsList>
          <TabsContent value={tab} className="mt-5">
            {deposit && walletAddress && contract && walletRawBalance <= 0 && !isLoadingBalances && (
              <div className="mb-4"><VaultAssetTrustlineCard assetContract={contract} assetSymbol={supply.symbol}
                assetName={supply.name} onTrustlineReady={refresh} /></div>
            )}
            <div className="space-y-3 rounded-2xl border border-transparent bg-mist p-4 focus-within:border-primary dark:bg-muted">
              <label htmlFor={id} className="block text-sm font-medium">{m.amount}</label>
              <div className="flex items-center gap-2">
                <input id={id} inputMode="decimal" placeholder="0" autoComplete="off" value={draft}
                  onChange={e => setAmount(e.target.value)} disabled={(!canSignTransactions && !needsSetup) || multi}
                  aria-invalid={!!problem} aria-describedby={id + '-balance'}
                  className="min-w-0 flex-1 bg-transparent text-3xl font-semibold tracking-tight tabular-nums outline-none placeholder:text-muted-foreground/60" />
                <TokenAvatar symbol={supply.symbol} size="sm" />
                <span className="text-sm font-semibold">{supply.symbol}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{deposit ? m.available : m.inVault} · {isLoadingBalances || !walletAddress ? '—' : format(available / 10 ** decimals)}</span>
                <Button variant="outline" size="sm" className="h-8 rounded-full text-xs text-primary"
                  disabled={!canSignTransactions || multi || isLoadingBalances || available <= 0 || !Number.isSafeInteger(available)}
                  onClick={() => setAmount(vaultInputFromRaw(available, decimals).replace('.', locale === 'pt-BR' ? ',' : '.'))}>
                  {m.max}
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      ) : (
        <>
          <h3 className="workspace-heading" aria-live="polite">{review}</h3>
          <p className="break-all text-3xl font-semibold tracking-tight tabular-nums">{format(amount)} {supply.symbol}</p>
          <TransferRoute toWallet={!deposit} wallet={walletAddress} vault={vaultMeta.vaultAddress} symbol={supply.symbol} />
        </>
      )}
      <div id={id + '-balance'} aria-live="polite" className="text-sm text-destructive empty:hidden">
        {!busy && !needsSetup && (multi ? m.multi : !walletAddress || !canSignTransactions ? m.signer : problem)}
      </div>
      <dl className="space-y-3 text-sm">
        <Row label={m.network} value={<NetworkLabel />} />
        {editing && deposit && <>
          <Row label={m.apy} value={apy > 0 ? format(apy, 2) + '%' : '—'} />
          <Row label={m.monthly} value={apy > 0 && amount ? format(earnings.monthly, 4) + ' ' + supply.symbol : '—'} />
          <Row label={m.yearly} value={apy > 0 && amount ? format(earnings.yearly, 4) + ' ' + supply.symbol : '—'} />
        </>}
        {!editing && <VaultTerms fees={vaultMeta.feesBps} />}
      </dl>
      {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
      {needsSetup ? <PollarWalletSetup /> : !walletAddress || !canSignTransactions ? (
        <Button asChild className="h-12 w-full"><Link href="/dashboard/wallets">{m.manage}<ArrowRight /></Link></Button>
      ) : editing ? (
        <Button disabled={!allowed} className="h-12 w-full" onClick={() => setStep('review')}>{review}<ArrowRight /></Button>
      ) : (
        <div className="space-y-2">
          <p className="mb-4 text-sm leading-relaxed text-muted-foreground">{m.signHint}</p>
          <Button className="h-12 w-full" disabled={busy || !allowed} onClick={confirm}>
            {busy ? <><Loader2 className="animate-spin" />{m.pending}</> : deposit ? m.confirmIn : m.confirmOut}
          </Button>
          <Button className="w-full" variant="ghost" disabled={busy} onClick={() => { setStep('edit'); setError('') }}>{m.edit}</Button>
        </div>
      )}
      {editing && variant !== 'panel' && <p className="text-xs text-muted-foreground">{t('treasury.invalid', { digits: decimals })}</p>}
    </div>
  )
}
