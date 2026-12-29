'use client'

import { useCallback, useState } from 'react'
import { useI18n } from '@/lib/i18n/provider'
import { rawToDisplayAmount } from '@/lib/defindex/amounts'
import { hasClientVaultConfigured } from '@/lib/defindex/client-config'
import { choiceStyle, switchStyle } from '@/components/dashboard/treasury-ui'
import { VaultHero } from '@/components/dashboard/vault-hero'
import { VaultListingCard } from '@/components/dashboard/vault-listing-card'
import { VaultDetailView } from '@/components/dashboard/vault-detail-view'
import { VaultMyPositions } from '@/components/dashboard/vault-my-positions'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useWallet } from '@/hooks/use-wallet'
import { useDefindex } from '@/hooks/useDefindex'
import { getPrimarySupplyAsset } from '@/lib/defindex/vault-display'
import { AlertCircle, RefreshCw, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'

type ViewerRole = 'investor' | 'pyme'

type VaultDashboardProps = {
  viewerRole?: ViewerRole
}

export function VaultDashboard({ viewerRole = 'investor' }: VaultDashboardProps) {
  const { t, messages: { treasury: m } } = useI18n()
  const [pageTab, setPageTab] = useState<'vaults' | 'positions'>('vaults')
  const [view, setView] = useState<'list' | 'detail'>('list')
  const [actionTab, setActionTab] = useState<'deposit' | 'withdraw'>('deposit')
  const [historyRefreshNonce, setHistoryRefreshNonce] = useState(0)

  const { isConnected, handleConnect, canSignTransactions, publicKey, walletInfo } = useWallet()
  const {
    walletBalance,
    walletRawBalance,
    vaultBalance,
    vaultRawBalance,
    dfTokens,
    isLoadingBalances,
    balanceError,
    vaultInfoError,
    vaultMeta,
    refreshBalances,
    depositToVault,
    withdrawFromVault,
  } = useDefindex()

  const handleDepositToVault = useCallback(async (...args: Parameters<typeof depositToVault>) => {
    const res = await depositToVault(...args)
    if (res && typeof res === 'object' && 'success' in res && res.success) {
      setHistoryRefreshNonce((n) => n + 1)
    }
    return res
  }, [depositToVault])

  const handleWithdrawFromVault = useCallback(async (...args: Parameters<typeof withdrawFromVault>) => {
    const res = await withdrawFromVault(...args)
    if (res && typeof res === 'object' && 'success' in res && res.success) {
      setHistoryRefreshNonce((n) => n + 1)
    }
    return res
  }, [withdrawFromVault])

  const showBalance = isConnected && !isLoadingBalances && !balanceError
  const isLoadingVault = hasClientVaultConfigured() && vaultMeta == null && !vaultInfoError
  const supply = getPrimarySupplyAsset(vaultMeta)

  const openDetail = (tab: 'deposit' | 'withdraw' = 'deposit') => {
    setActionTab(tab)
    setView('detail')
    setPageTab('vaults')
  }

  return (
    <div className="space-y-8">
      {view === 'list' && (
        <VaultHero
          tvl={vaultMeta?.totals?.tvlDisplay}
          apy={vaultMeta?.apy}
          supplySymbol={supply.symbol}
          isLoading={isLoadingVault}
        />
      )}

      <Tabs value={pageTab} onValueChange={(v) => setPageTab(v as 'vaults' | 'positions')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className={switchStyle + ' max-w-xs flex-1'} aria-label={m.vault}>
            <TabsTrigger value="vaults" className={choiceStyle}>{m.vaults}</TabsTrigger>
            <TabsTrigger value="positions" className={choiceStyle}>{m.positions}</TabsTrigger>
          </TabsList>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoadingBalances}
            onClick={() => {
              void refreshBalances()
            }}
            aria-label={m.refresh} className="gap-1.5 rounded-full"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoadingBalances && 'animate-spin')} />
            <span className="hidden sm:inline">{m.refresh}</span>
          </Button>
        </div>

        <TabsContent value="vaults" className="mt-5">
          {view === 'list' ? (
            <>
              {(vaultInfoError || balanceError) && (
                <p role="alert" className="mb-4 break-words text-sm text-destructive">{vaultInfoError ?? balanceError}</p>
              )}
              <VaultListingCard
                vaultMeta={vaultMeta}
                isLoading={isLoadingVault}
                onOpen={() => openDetail('deposit')}
                onDeposit={() => openDetail('deposit')}
                onWithdraw={() => openDetail('withdraw')}
                walletBalance={showBalance ? rawToDisplayAmount(walletRawBalance) || walletBalance : undefined}
                vaultBalance={showBalance ? rawToDisplayAmount(vaultRawBalance) || vaultBalance : undefined}
              />
            </>
          ) : (
            <VaultDetailView
              vaultMeta={vaultMeta}
              isLoadingVault={isLoadingVault}
              vaultInfoError={vaultInfoError ?? balanceError}
              walletBalance={walletBalance}
              walletRawBalance={walletRawBalance}
              vaultBalance={vaultBalance}
              vaultRawBalance={vaultRawBalance}
              canSignTransactions={canSignTransactions}
              walletAddress={walletInfo?.address ?? publicKey ?? undefined}
              isLoadingBalances={isLoadingBalances}
              depositToVault={handleDepositToVault}
              withdrawFromVault={handleWithdrawFromVault}
              onRefreshBalances={refreshBalances}
              onBack={() => setView('list')}
              initialTab={actionTab}
              enablePollarProvisioning={viewerRole === 'investor'}
            />
          )}
        </TabsContent>

        <TabsContent value="positions" className="mt-5 space-y-6">
          {!isConnected ? (
            <Card className="overflow-hidden">
              <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
                    <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <p className="font-medium">{m.connectPosition}</p>
                    <p className="text-sm text-muted-foreground">
                      {m[viewerRole]}
                    </p>
                  </div>
                </div>
                <Button onClick={handleConnect} className="rounded-full">
                  {t('wallet.connectWallet')}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              {(balanceError || vaultInfoError) && (
                <div className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{balanceError ?? vaultInfoError}</span>
                </div>
              )}

              <VaultMyPositions
                walletAddress={walletInfo?.address ?? publicKey ?? ''}
                walletBalance={walletBalance}
                vaultBalance={vaultBalance}
                dfTokens={dfTokens}
                vaultMeta={vaultMeta}
                isLoadingBalances={isLoadingBalances}
                historyRefreshNonce={historyRefreshNonce}
                onDeposit={() => {
                  setPageTab('vaults')
                  openDetail('deposit')
                }}
                onWithdraw={() => {
                  setPageTab('vaults')
                  openDetail('withdraw')
                }}
              />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
