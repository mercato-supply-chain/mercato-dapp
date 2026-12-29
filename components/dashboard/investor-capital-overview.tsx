'use client'

import { useMemo } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Wallet, Sprout, Coins, RefreshCw, AlertCircle } from 'lucide-react'
import { useWallet } from '@/hooks/use-wallet'
import { useDefindex } from '@/hooks/useDefindex'
import { MercatoVaultActions } from '@/components/dashboard/mercato-vault-actions'
import { buildCapitalState, totalCapital } from '@/lib/capital'
import { formatDecimal, formatPercent } from '@/lib/format'

type ViewerRole = 'investor' | 'pyme'

export function InvestorCapitalOverview({ viewerRole = 'investor' }: { viewerRole?: ViewerRole }) {
  const { isConnected, handleConnect, canSignTransactions, publicKey, walletInfo } = useWallet()
  const {
    walletBalance,
    walletRawBalance,
    vaultBalance,
    vaultRawBalance,
    availableCapital,
    isLoadingBalances,
    balanceError,
    vaultInfoError,
    vaultMeta,
    refreshBalances,
    depositToVault,
    withdrawFromVault,
  } = useDefindex()

  const capitalState = useMemo(
    () =>
      buildCapitalState({
        wallet: walletBalance,
        inVault: vaultBalance,
        allocated: 0,
      }),
    [walletBalance, vaultBalance],
  )

  const total = useMemo(() => totalCapital(capitalState), [capitalState])

  const yieldShare = useMemo(() => {
    if (total <= 0) return 0
    return (capitalState.inVault / total) * 100
  }, [capitalState.inVault, total])

  if (!isConnected) {
    return (
      <Card className="mb-8 border-emerald-200/50 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/10">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40">
              <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="font-medium">Connect your wallet to view capital</p>
              <p className="text-sm text-muted-foreground">
                {viewerRole === 'pyme'
                  ? 'See your business wallet, Mercato vault yield, and funds ready for deals in one place.'
                  : 'See balances across wallet, vault yield, and available capital in one place.'}
              </p>
            </div>
          </div>
          <Button onClick={handleConnect} size="sm">
            Connect wallet
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="mb-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">
            {viewerRole === 'pyme' ? 'Treasury & yield' : 'Capital overview'}
          </h2>
          <p className="text-xs text-muted-foreground">
            Total capital{' '}
            <span className="font-medium tabular-nums text-foreground">
              ${formatDecimal(total, { maxFractionDigits: 2 })}
            </span>
            {capitalState.inVault > 0 && (
              <>
                {' · '}
                <span className="tabular-nums">
                  {formatDecimal(yieldShare, { maxFractionDigits: 1 })}% earning yield
                </span>
              </>
            )}
            {vaultMeta != null && Number.isFinite(vaultMeta.apy) && (
              <>
                {' · '}
                <span className="tabular-nums">
                  {vaultMeta.name} ({vaultMeta.symbol}) ·{' '}
                  {formatPercent(vaultMeta.apy, { maxFractionDigits: 1 })} APY
                </span>
              </>
            )}
          </p>
        </div>
        <Button
          onClick={() => void refreshBalances()}
          variant="ghost"
          size="sm"
          disabled={isLoadingBalances}
          className="gap-1.5 text-xs"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoadingBalances ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </div>

      {(balanceError || vaultInfoError) && (
        <div className="mb-3 flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{balanceError ?? vaultInfoError}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <BalanceCard
          icon={Wallet}
          label="Wallet"
          description="Liquid USDC in your wallet"
          value={capitalState.wallet}
          tone="blue"
          isLoading={isLoadingBalances}
        />
        <BalanceCard
          icon={Sprout}
          label="Vault (Yield)"
          description={
            vaultMeta
              ? `Capital in ${vaultMeta.name} (${vaultMeta.symbol})`
              : 'Capital earning DeFindex yield (Mercato vault)'
          }
          value={capitalState.inVault}
          tone="emerald"
          isLoading={isLoadingBalances}
        />
        <BalanceCard
          icon={Coins}
          label="Available"
          description="Ready to deploy into deals"
          value={availableCapital}
          tone="amber"
          isLoading={isLoadingBalances}
        />
      </div>

      <div className="mt-4">
        <MercatoVaultActions
          vaultMeta={vaultMeta}
          walletBalance={walletBalance}
          walletRawBalance={walletRawBalance}
          vaultBalance={vaultBalance}
          vaultRawBalance={vaultRawBalance}
          canSignTransactions={canSignTransactions}
          walletAddress={walletInfo?.address ?? publicKey ?? undefined}
          isLoadingBalances={isLoadingBalances}
          depositToVault={depositToVault}
          withdrawFromVault={withdrawFromVault}
          onRefreshBalances={refreshBalances}
          enablePollarProvisioning={viewerRole === 'investor'}
        />
      </div>
    </div>
  )
}

interface BalanceCardProps {
  icon: React.ElementType
  label: string
  description: string
  value: number
  tone: 'blue' | 'emerald' | 'amber'
  isLoading: boolean
}

const TONES: Record<BalanceCardProps['tone'], { icon: string; bg: string }> = {
  blue: {
    icon: 'text-primary',
    bg: 'bg-mist dark:bg-muted',
  },
  emerald: {
    icon: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/30',
  },
  amber: {
    icon: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/30',
  },
}

function BalanceCard({
  icon: Icon,
  label,
  description,
  value,
  tone,
  isLoading,
}: BalanceCardProps) {
  const palette = TONES[tone]
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardDescription>{label}</CardDescription>
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${palette.bg}`}
          >
            <Icon className={`h-4 w-4 ${palette.icon}`} />
          </div>
        </div>
        <CardTitle className="text-3xl tabular-nums [overflow-wrap:anywhere]">
          {isLoading ? (
            <Skeleton className="h-8 w-28" />
          ) : (
            <>
              <span className="text-base font-medium text-muted-foreground">$</span>
              {formatDecimal(value, { maxFractionDigits: 2 })}
            </>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  )
}
