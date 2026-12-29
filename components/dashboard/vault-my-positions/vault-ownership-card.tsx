import { intlLocales, formatMoney } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import { Users } from 'lucide-react'
import { OwnershipStat } from '@/components/dashboard/vault-my-positions/ownership-stat'
import { VaultSectionHeader } from '@/components/dashboard/vault-ui'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCompactCurrency } from '@/lib/defindex/vault-display'
import { buildVaultPositionSummary } from '@/lib/defindex/vault-position'

export type VaultOwnershipCardProps = {
  ownership: ReturnType<typeof buildVaultPositionSummary>
  supplySymbol: string
  isLoading: boolean
}

export function VaultOwnershipCard({
  ownership,
  supplySymbol,
  isLoading,
}: VaultOwnershipCardProps) {
  const { locale, messages: { treasury: m } } = useI18n()
  const tvl = ownership.vaultTvlDisplay
  const userPct = Math.min(100, Math.max(0, ownership.userSharePercent))
  const othersPct = Math.min(100, Math.max(0, ownership.othersSharePercent))

  return (
    <Card className="border-border/70 shadow-sm">
      <CardContent className="p-5 sm:p-6">
        <VaultSectionHeader
          title={m.ownership}
          description={m.ownershipBody}
          icon={Users}
        />

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-full rounded-full" />
            <div className="grid gap-3 sm:grid-cols-3">
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
            </div>
          </div>
        ) : tvl <= 0 && !ownership.hasPosition ? (
          <p className="rounded-xl border border-dashed border-border/80 px-4 py-8 text-center text-sm text-muted-foreground">
            {m.noData}
          </p>
        ) : (
          <>
            <div
              className="mb-4 flex h-3 overflow-hidden rounded-full bg-muted"
              role="img"
              aria-label={`${m.contribution} ${userPct.toFixed(1)}%, ${m.others} ${othersPct.toFixed(1)}%`}
            >
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${userPct}%` }}
              />
              <div
                className="h-full bg-slate-300 transition-all dark:bg-slate-600"
                style={{ width: `${othersPct}%` }}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <OwnershipStat
                label={m.contribution}
                value={formatMoney(locale, ownership.userPositionDisplay)}
                sublabel={`${userPct.toFixed(1)}% · ${supplySymbol}`}
                accent="emerald"
              />
              <OwnershipStat
                label={m.others}
                value={formatMoney(locale, ownership.othersDisplay)}
                sublabel={
                  ownership.isSoleDepositor
                    ? m.only
                    : `${othersPct.toFixed(1)}% · ${supplySymbol}`
                }
              />
              <OwnershipStat
                label={m.tvl}
                value={formatCompactCurrency(tvl, intlLocales[locale])}
                sublabel={m.managed}
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
