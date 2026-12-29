'use client'

import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { TokenAvatar } from '@/components/dashboard/vault-ui'
import { NetworkLabel } from '@/components/dashboard/treasury-ui'
import { hasClientVaultConfigured } from '@/lib/defindex/client-config'
import { getPrimarySupplyAsset, truncateContractAddress } from '@/lib/defindex/vault-display'
import { intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import type { MercatoVaultMeta } from '@/hooks/useDefindex'

type VaultListingCardProps = {
  vaultMeta: MercatoVaultMeta | null
  isLoading: boolean
  onOpen: () => void
  onDeposit: () => void
  onWithdraw: () => void
  walletBalance?: number
  vaultBalance?: number
}

export function VaultListingCard({
  vaultMeta, isLoading, onOpen, onDeposit, onWithdraw, walletBalance, vaultBalance,
}: VaultListingCardProps) {
  const { locale, t, messages: { treasury: m } } = useI18n()
  const supply = getPrimarySupplyAsset(vaultMeta)
  if (isLoading && !vaultMeta) return <Skeleton className="h-56 rounded-2xl" />
  if (!vaultMeta) {
    return (
      <div role="status" className="rounded-2xl border border-dashed p-8 text-center">
        <h2 className="font-semibold">{m.noVault}</h2>
        {!hasClientVaultConfigured() && <p className="mt-2 text-sm text-muted-foreground">{m.notConfigured}</p>}
      </div>
    )
  }

  return (
    <article className="grid items-center gap-6 rounded-2xl border bg-card p-5 sm:p-7 xl:grid-cols-[1.2fr_1fr] xl:gap-10">
      <div className="min-w-0">
        <div className="flex items-center gap-4">
          <TokenAvatar symbol={supply.symbol} size="lg" />
          <div className="min-w-0">
            <h2 className="workspace-heading break-words">{vaultMeta.name}</h2>
            <p className="mt-1 font-mono text-xs text-muted-foreground">{truncateContractAddress(vaultMeta.vaultAddress, 8, 6)}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <NetworkLabel /> {m.creator} Mercato
        </div>
        <p className="my-4 text-sm leading-relaxed text-muted-foreground">{t('treasury.strategyBody', { symbol: supply.symbol })}</p>
        <button type="button" onClick={onOpen} className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
          {m.view}<ArrowRight className="size-4" />
        </button>
      </div>
      <div className="min-w-0 border-t pt-5 xl:border-l xl:border-t-0 xl:pl-8 xl:pt-0">
        <dl className="space-y-3">
          {([[m.wallet, walletBalance], [m.inVault, vaultBalance]] as const).map(([label, balance]) => (
            <div className="flex flex-wrap items-center justify-between gap-2" key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-semibold tabular-nums">{balance?.toLocaleString(intlLocales[locale], { maximumFractionDigits: 7 }) ?? '—'} {supply.symbol}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button className="h-11" onClick={onDeposit}>{m.deposit}</Button>
          <Button className="h-11" variant="outline" onClick={onWithdraw}>{m.withdraw}</Button>
        </div>
      </div>
    </article>
  )
}
