'use client'

import { intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import { DefindexPill, StellarMark } from '@/components/dashboard/vault-ui'
import { formatCompactCurrency } from '@/lib/defindex/vault-display'
import { cn } from '@/lib/utils'

type VaultHeroProps = {
  tvl?: number
  apy?: number
  supplySymbol?: string
  isLoading?: boolean
}

export function VaultHero({ tvl, apy, supplySymbol = 'USDC', isLoading }: VaultHeroProps) {
  const { t, locale } = useI18n()
  const hasApy = apy != null && Number.isFinite(apy) && apy > 0
  const hasTvl = tvl != null && Number.isFinite(tvl) && tvl > 0

  return (
    <section className="rounded-2xl bg-mist dark:bg-muted">
      <div className="grid gap-6 p-5 sm:p-7 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <StellarMark className="shrink-0" />
            <DefindexPill className="shrink-0" />
          </div>

          <h1 className="market-heading">{t('dashboardNav.vault')}</h1>
          <p className="mt-3 max-w-lg leading-relaxed text-muted-foreground">
            {t('dashboardNav.vaultDescription').replace('USDC', supplySymbol)}
          </p>
        </div>

        <div className="grid w-full grid-cols-[1.35fr_1fr] gap-2 sm:gap-3 xl:w-[22rem] xl:shrink-0">
          <HeroStat
            label="TVL"
            value={hasTvl ? formatCompactCurrency(tvl, intlLocales[locale]) : '—'}
            isLoading={isLoading}
          />
          <HeroStat
            label="APY"
            value={hasApy ? apy.toLocaleString(intlLocales[locale], { maximumFractionDigits: 2 }) + '%' : '—'}
            isLoading={isLoading}
            accent={hasApy}
          />
        </div>
      </div>
    </section>
  )
}

function HeroStat({
  label,
  value,
  isLoading,
  accent,
}: {
  label: string
  value: string
  isLoading?: boolean
  accent?: boolean
}) {
  return (
    <div className="border border-border/60 bg-card flex min-h-[4.75rem] min-w-0 flex-col justify-center rounded-xl px-3 py-2.5 sm:rounded-2xl sm:px-4 sm:py-3">
      <p className="truncate text-xs font-medium text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          'mt-0.5 [overflow-wrap:anywhere] font-semibold text-base tabular-nums tracking-tight sm:text-xl',
          accent && 'text-primary',
          isLoading && 'animate-pulse text-muted-foreground/50',
        )}
      >
        {isLoading ? '···' : value}
      </p>
    </div>
  )
}
