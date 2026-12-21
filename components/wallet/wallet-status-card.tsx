'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Wallet,
  RefreshCw,
  ExternalLink,
  Copy,
  AlertCircle,
  CircleCheckBig,
  Loader2,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { toast } from 'sonner'
import { useMercatoWallet } from '@/hooks/use-mercato-wallet'
import { useNavAuth } from '@/components/providers/nav-auth-provider'
import { useI18n } from '@/lib/i18n/provider'
import { PollarWalletKitLimitations } from '@/lib/mercato-wallet'
import type { ActivationOutcome, ActivationResult } from '@/app/api/pollar/activate/route'

function formatBalance(value: string | null): string {
  if (value == null) return '—'
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return value
  return parsed.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

/** Map the authenticated user's role to their primary entry-point path. */
function roleEntryHref(userType: string | undefined): string {
  switch (userType) {
    case 'pyme':
      return '/create-deal'
    case 'investor':
      return '/deals'
    case 'supplier':
      return '/dashboard/supplier-profile'
    default:
      return '/dashboard'
  }
}

export function WalletStatusCard() {
  const { t } = useI18n()
  const { profile } = useNavAuth()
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
  const [activating, setActivating] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshDone, setRefreshDone] = useState(false)
  const [activationOutcome, setActivationOutcome] = useState<ActivationOutcome | null>(null)
  const [activationError, setActivationError] = useState<string | null>(null)

  const handleRefreshBalance = useCallback(async () => {
    setRefreshing(true)
    setRefreshDone(false)
    try {
      await refreshBalance()
      setRefreshDone(true)
      setTimeout(() => setRefreshDone(false), 2000)
    } finally {
      setRefreshing(false)
    }
  }, [refreshBalance])

  const copyAddress = async () => {
    if (!publicKey) return
    await navigator.clipboard.writeText(publicKey)
    toast.success(t('walletStatus.addressCopiedToast'))
  }

  // Activation only applies to connected Pollar embedded wallets that are not yet active.
  // External wallets and any address that does not match the connected Pollar
  // identity never reach the funding endpoint — the guard here and the server-side
  // profile check together ensure zero funding attempts for unrelated addresses.
  const canActivate =
    provider === 'pollar' &&
    isEmbedded &&
    Boolean(publicKey) &&
    status !== 'active'

  const handleActivate = async () => {
    if (!canActivate || !publicKey) {
      toast.error(t('walletStatus.activateUnavailable'))
      return
    }
    if (activating) return

    setActivating(true)
    setActivationError(null)
    try {
      // Do not forward publicKey — the route derives it from the authenticated
      // session. The server rejects any caller-supplied key that doesn't match.
      const response = await fetch('/api/pollar/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const data = (await response.json().catch(() => ({}))) as
        ActivationResult & { error?: string }

      const outcome: ActivationOutcome | undefined = data.outcome

      if (!response.ok && !outcome) {
        throw new Error(data.error ?? t('walletStatus.activateFailed'))
      }

      switch (outcome) {
        case 'active':
          setActivationOutcome('active')
          toast.success(t('walletStatus.walletActivated'))
          break
        case 'already_funded':
          setActivationOutcome('already_funded')
          toast.success(t('walletStatus.activateAlreadyFunded'))
          break
        case 'pending_approval':
          setActivationOutcome('pending_approval')
          toast.info(t('walletStatus.activatePendingApproval'))
          break
        case 'temporary_failure':
        default:
          setActivationOutcome('temporary_failure')
          setActivationError(data.error ?? t('walletStatus.activateFailed'))
          toast.error(data.error ?? t('walletStatus.activateFailed'))
      }
    } catch (error) {
      setActivationOutcome('temporary_failure')
      const message = error instanceof Error ? error.message : t('walletStatus.activateFailed')
      setActivationError(message)
      toast.error(message)
    } finally {
      setActivating(false)
    }
  }

  // ── Walletless: read-only page with role-based guidance ──
  if (!isConnected || !publicKey) {
    const userType = profile?.user_type
    const entryHref = roleEntryHref(userType)

    return (
      <Card className="border-border/60 bg-gradient-to-br from-background via-background to-muted/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Wallet className="h-4 w-4" aria-hidden />
            {t('walletStatus.walletSetupTitle')}
          </CardTitle>
          <CardDescription>
            {t('walletStatus.walletSetupDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {userType && (
            <p className="text-sm text-muted-foreground">
              {t('walletStatus.walletSetupRoleHint')}{' '}
              <Link href={entryHref} className="underline underline-offset-2">
                {t('walletStatus.walletSetupRoleLink')}
              </Link>
            </p>
          )}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={connectExternalWallet} className="sm:flex-1">
              {t('wallet.connectStellarMenu')}
            </Button>
            <Button onClick={connectPollarWallet} variant="secondary" className="sm:flex-1">
              {t('wallet.continuePollarEmbedded')}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-border/60 bg-gradient-to-br from-emerald-500/5 via-background to-background">
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Wallet className="h-4 w-4" aria-hidden />
            {walletName || t('walletStatus.defaultWalletName')}
          </CardTitle>
          <Badge variant={status === 'active' ? 'secondary' : 'outline'} className="uppercase tracking-wide">
            {provider === 'pollar' || isEmbedded ? t('walletStatus.embedded') : t('walletStatus.external')}
          </Badge>
          {status && (
            <Badge variant={status === 'active' ? 'default' : 'outline'} className="uppercase tracking-wide">
              {status === 'pending' ? t('wallet.statusPending') : status === 'active' ? t('wallet.statusActive') : status}
            </Badge>
          )}
        </div>
        <CardDescription className="break-all font-mono text-xs">
          {publicKey}
        </CardDescription>
        {provider === 'pollar' && status !== 'active' && (
          <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>
              {t('walletStatus.pendingActivationHint')} {PollarWalletKitLimitations}
            </span>
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border/60 bg-background/70 p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">USDC</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {balances ? formatBalance(balances.usdc) : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-border/60 bg-background/70 p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">XLM</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {balances ? formatBalance(balances.xlm) : '—'}
            </p>
          </div>
        </div>

        {(() => {
          if (!txHistory || txHistory.step !== 'loaded') return null
          const history = txHistory as { data?: { records?: unknown[] } }
          const records = history.data?.records ?? []
          return (
            <div className="rounded-lg border border-border/60 bg-background/70 p-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {t('walletStatus.txHistory')}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('walletStatus.txHistoryCount', { count: records.length })}
              </p>
            </div>
          )
        })()}

        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => void handleRefreshBalance()}
            variant="outline"
            size="sm"
            className="gap-2"
            disabled={refreshing}
            aria-label={t('walletStatus.refreshBalance')}
            aria-busy={refreshing}
          >
            {refreshing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            ) : refreshDone ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden />
            )}
            {t('walletStatus.refreshBalance')}
          </Button>
          <Button
            onClick={copyAddress}
            variant="outline"
            size="sm"
            className="gap-2"
            aria-label={t('walletStatus.copyAddress')}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden />
            {t('walletStatus.copyAddress')}
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="gap-2"
          >
            <a
              href={`https://stellar.expert/explorer/${process.env.NEXT_PUBLIC_TRUSTLESS_NETWORK === 'mainnet' ? 'public' : 'testnet'}/account/${publicKey}`}
              target="_blank"
              rel="noreferrer"
              aria-label={t('walletStatus.viewExplorerAriaLabel')}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              {t('walletStatus.viewExplorer')}
            </a>
          </Button>
          <Button onClick={disconnect} variant="ghost" size="sm">
            {t('walletStatus.disconnect')}
          </Button>
        </div>
        {/* Kept mounted so screen readers pick up the change when the refresh finishes. */}
        <span role="status" aria-live="polite" className="sr-only">
          {refreshDone ? t('walletStatus.balanceRefreshed') : ''}
        </span>

        {canActivate && (
          <div className="space-y-2">
            {activationOutcome === 'pending_approval' && (
              <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{t('walletStatus.activatePendingApproval')}</span>
              </div>
            )}
            {activationOutcome === 'temporary_failure' && (
              <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{activationError || t('walletStatus.activateFailed')}</span>
              </div>
            )}
            {activationOutcome === 'already_funded' && (
              <div className="flex items-start gap-2 rounded-md border border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{t('walletStatus.activateAlreadyFunded')}</span>
              </div>
            )}
            <Button
              onClick={() => void handleActivate()}
              disabled={activating || !publicKey || activationOutcome === 'pending_approval'}
              className="w-full gap-2"
              aria-busy={activating}
            >
              {activating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <CircleCheckBig className="h-4 w-4" aria-hidden />
              )}
              {activationOutcome === 'temporary_failure'
                ? t('walletStatus.activateRetry')
                : t('walletStatus.activateEmbedded')}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
