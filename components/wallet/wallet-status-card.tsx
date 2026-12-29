'use client'

import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { NetworkLabel } from '@/components/dashboard/treasury-ui'
import { TokenAvatar } from '@/components/dashboard/vault-ui'
import { stellarExpertExplorerBase } from '@/lib/stellar/explorer'
import { Badge } from '@/components/ui/badge'
import { ArrowDownLeft, ArrowUpRight, ShieldCheck, Fingerprint, Wallet, RefreshCw, ExternalLink, Copy, AlertCircle, CircleCheckBig, Loader2, CheckCircle2 } from 'lucide-react'
import { useNavAuth } from '@/components/providers/nav-auth-provider'
import type { ActivationResult } from '@/lib/pollar/activation'
import { toast } from 'sonner'
import { useMercatoWallet } from '@/hooks/use-mercato-wallet'
import type { Locale } from '@/lib/i18n/config'
import { intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import { getStellarNetwork } from '@/lib/mercato-wallet'

function formatBalance(value: string | null, locale: Locale): string {
  if (value == null) return '—'
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return value
  return parsed.toLocaleString(intlLocales[locale], { maximumFractionDigits: 7 })
}

export function WalletStatusCard({ compact = false }: { compact?: boolean }) {
  const { t, locale, messages: { treasury: m, walletStatus: labels } } = useI18n()
  const {
    provider,
    publicKey,
    status,
    isConnected,
    isEmbedded,
    balances,
    txHistory,
    walletName,
    connectExternalWallet,
    connectPollarWallet,
    disconnect,
    refreshBalance,
  } = useMercatoWallet()
  const { profile } = useNavAuth()
  const [activation, setActivation] = useState<{ key: string; outcome: ActivationResult['outcome']; error?: string } | null>(null)
  const outcome = activation?.key === publicKey ? activation?.outcome : undefined
  const active = outcome === 'active' || outcome === 'already_funded'
  const canActivate = provider === 'pollar' && isEmbedded && publicKey && status !== 'active' && !active
  const [activating, setActivating] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshDone, setRefreshDone] = useState(false)

  const handleRefreshBalance = useCallback(async () => {
    setRefreshing(true)
    setRefreshDone(false)
    try {
      await refreshBalance()
      setRefreshDone(true)
      setTimeout(() => setRefreshDone(false), 2000)
    } catch {
      toast.error(m.refreshError)
    } finally {
      setRefreshing(false)
    }
  }, [refreshBalance, m.refreshError])

  const copyAddress = async () => {
    if (!publicKey) return
    try {
      await navigator.clipboard.writeText(publicKey)
      toast.success(labels.addressCopiedToast)
    } catch {
      toast.error(m.copyError)
    }
  }

  const handleActivate = async () => {
    if (!canActivate || !publicKey || activating || outcome === 'pending_approval') return
    setActivating(true)
    try {
      const response = await fetch('/api/pollar/activate', { method: 'POST' })
      const data = (await response.json()) as Partial<ActivationResult> & { error?: string }
      if (response.ok && (data.outcome === 'active' || data.outcome === 'already_funded')) {
        setActivation({ key: publicKey, outcome: data.outcome })
        toast.success(data.outcome === 'active' ? labels.walletActivated : labels.activateAlreadyFunded)
        void handleRefreshBalance()
      } else if (data.outcome === 'pending_approval') {
        setActivation({ key: publicKey, outcome: data.outcome })
        toast.info(labels.activatePendingApproval)
      } else {
        throw new Error(data.error || data.message || labels.activateTemporaryFailure)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : labels.activateFailed
      setActivation({ key: publicKey, outcome: 'temporary_failure', error: message })
      toast.error(message)
    } finally {
      setActivating(false)
    }
  }

  const [connecting, setConnecting] = useState<string | null>(null)
  if (!isConnected || !publicKey) {
    const role = profile?.user_type
    const entryHref = role === 'pyme' ? '/create-deal' : role === 'supplier' ? '/dashboard/supplier-profile'
      : role === 'investor' ? '/deals' : '/dashboard'
    const choices = [
      { id: 'external', icon: Wallet, title: m.external, body: m.externalBody, action: t('wallet.connectStellarMenu'), connect: connectExternalWallet },
      { id: 'embedded', icon: Fingerprint, title: m.embedded, body: m.embeddedBody, action: t('wallet.continuePollarEmbedded'), connect: connectPollarWallet },
    ]
    return (
      <section className={compact ? 'space-y-3 rounded-2xl border bg-card p-5' : 'space-y-5'}>
        {compact && <><h2 className="font-semibold">{labels.walletSetupTitle}</h2><p className="text-sm text-muted-foreground">{t('settings.sectionWalletDesc')}</p></>}
        <div className={compact ? 'grid gap-3' : 'grid gap-5 lg:grid-cols-2'}>
          {choices.map(({ id, icon: Icon, title, body, action, connect }) => (
            <div key={id} className={compact ? '' : 'flex min-w-0 flex-col rounded-2xl border bg-card p-5 sm:p-7'}>
              {!compact && <>
                <span className="mb-5 grid size-12 place-items-center rounded-2xl bg-mist text-primary dark:bg-muted"><Icon className="size-6" /></span>
                <h2 className="workspace-heading">{title}</h2>
                <p className="mb-6 mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </>}
              <Button type="button" variant={id === 'external' ? 'default' : 'outline'}
                className="h-auto min-h-12 w-full whitespace-normal rounded-full" disabled={connecting !== null}
                onClick={async () => {
                  setConnecting(id)
                  try { await connect() } catch { toast.error(m.connectError) } finally { setConnecting(null) }
                }}>
                {connecting === id && <Loader2 className="animate-spin" />}{action}
              </Button>
            </div>
          ))}
        </div>
        {role && <p className="text-sm text-muted-foreground">{labels.walletSetupRoleHint}{' '}
          <Link className="font-medium text-primary underline-offset-4 hover:underline" href={entryHref}>{labels.walletSetupRoleLink}</Link>
        </p>}
        {!compact && <p className="flex items-start gap-3 rounded-2xl bg-mist p-5 text-sm leading-relaxed dark:bg-muted"><ShieldCheck className="size-5 shrink-0 text-primary" />{m.safety}</p>}
      </section>
    )
  }

  const explorer = `${stellarExpertExplorerBase(getStellarNetwork())}/account/${publicKey}`
  const history = txHistory?.step === 'loaded' ? (txHistory.data?.records ?? []) : null
  const currentStatus = provider === 'pollar' && active ? 'active' : status
  const pending = provider === 'pollar' && currentStatus !== 'active'
  const RefreshIcon = refreshing ? Loader2 : refreshDone ? CheckCircle2 : RefreshCw

  return (
    <div className="min-w-0 space-y-6">
      <section className="overflow-hidden rounded-2xl border bg-card">
        <div className="space-y-6 bg-mist p-5 dark:bg-muted sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Wallet className="size-5 text-primary" />
              <h2 className="text-lg font-semibold tracking-tight">{walletName || labels.defaultWalletName}</h2>
              <Badge variant="outline">{isEmbedded || provider === 'pollar' ? labels.embedded : labels.external}</Badge>
              {currentStatus && <Badge className="capitalize" variant={pending ? 'outline' : 'default'}>{t(currentStatus === 'pending' ? 'wallet.statusPending' : 'wallet.statusActive')}</Badge>}
            </div>
            <NetworkLabel network={getStellarNetwork()} />
          </div>
          <dl className={compact ? 'grid gap-5' : 'grid gap-6 sm:grid-cols-2'}>
            {(['USDC', 'XLM'] as const).map(symbol => (
              <div key={symbol} className="min-w-0">
                <dt className="flex items-center gap-2 text-sm font-medium"><TokenAvatar symbol={symbol} size="sm" />{symbol}</dt>
                <dd className={`mt-2 break-all font-semibold tracking-[-0.04em] text-pine tabular-nums dark:text-foreground ${compact ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}>
                  {balances ? formatBalance(symbol === 'USDC' ? balances.usdc : balances.xlm, locale) : '—'}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center gap-3">
            {!compact && <>
              <Button asChild><Link href="/dashboard/ramp"><ArrowDownLeft />{m.add}</Link></Button>
              <Button variant="outline" asChild><Link href="/dashboard/ramp?direction=out"><ArrowUpRight />{m.cash}</Link></Button>
            </>}
            <Button onClick={handleRefreshBalance} variant="ghost" className="px-2 text-primary" disabled={refreshing} aria-busy={refreshing}>
              <RefreshIcon className={refreshing ? 'animate-spin' : ''} />{labels.refreshBalance}
            </Button>
            <span role="status" className="sr-only">{refreshDone ? labels.balanceRefreshed : ''}</span>
            {balances?.updatedAt && <time dateTime={balances.updatedAt} className="text-xs text-muted-foreground sm:ml-auto">{m.updated} {new Date(balances.updatedAt).toLocaleString(intlLocales[locale], { dateStyle: 'short', timeStyle: 'short' })}</time>}
          </div>
        </div>
        <div className="space-y-4 p-5 sm:p-7">
          <h3 className="text-sm font-semibold">{m.address}</h3>
          <p className="select-all break-all font-mono text-sm text-muted-foreground">{publicKey}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={copyAddress} variant="outline"><Copy />{labels.copyAddress}</Button>
            <Button asChild variant="outline">
              <a href={explorer} target="_blank" rel="noreferrer" aria-label={labels.viewExplorerAriaLabel}><ExternalLink />{labels.viewExplorer}</a>
            </Button>
            <Button onClick={disconnect} variant="ghost" disabled={activating} className="text-muted-foreground">{labels.disconnect}</Button>
          </div>
          {canActivate && <>
            <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertCircle className="mt-0.5 size-4 shrink-0" /><span role="status">{outcome === 'pending_approval' ? labels.activatePendingApproval :
                outcome === 'temporary_failure' ? activation?.error : m.activation}</span>
            </p>
            <Button onClick={handleActivate} aria-busy={activating} disabled={activating || outcome === 'pending_approval'} className="h-auto min-h-11 w-full whitespace-normal">
              {activating ? <Loader2 className="animate-spin" /> : <CircleCheckBig />}{outcome === 'temporary_failure' ? labels.activateRetry : labels.activateEmbedded}
            </Button>
          </>}
        </div>
      </section>
      {(!compact || history) && (
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{labels.txHistory}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{history ? t('walletStatus.txHistoryCount', { count: history.length }) : m.activityHint}</p>
          </div>
          <a href={explorer} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
            Stellar Expert <ExternalLink className="size-4" />
          </a>
        </section>
      )}
    </div>
  )
}
