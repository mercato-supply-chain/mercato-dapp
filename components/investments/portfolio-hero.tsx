import Link from 'next/link'
import { ArrowRight, TrendingUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatInvestUsd } from '@/lib/investments/portfolio-metrics'
import type { InvestorPortfolio } from '@/lib/investments/types'

type PortfolioHeroProps = {
  portfolio: InvestorPortfolio
  labels: {
    weightedRate: string
    titlePossessive: string
    titleDefault: string
    subtitle: string
    portfolioValue: string
    totalReturn: string
    browseDeals: string
    activePositions: string
  }
}

export function PortfolioHero({ portfolio, labels }: PortfolioHeroProps) {
  const { metrics, displayName } = portfolio
  const title = displayName
    ? labels.titlePossessive.replace('{name}', displayName)
    : labels.titleDefault

  const portfolioValue = metrics.activeCapital + metrics.completedPrincipal
  const totalReturnDisplay =
    metrics.completedCount > 0
      ? `+${metrics.netReturnPercent.toFixed(1)}%`
      : metrics.weightedApr > 0
        ? `${metrics.weightedApr.toFixed(1)}%`
        : '—'

  return (
    <header className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-mist p-5 [overflow-wrap:anywhere] dark:bg-muted sm:p-7">
      <div className="min-w-0 flex-[1_1_24rem]">
        <h1 className="market-heading">{title}</h1>
        <p className="mt-2 text-base text-muted-foreground">{labels.subtitle}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge
            variant="outline"
            className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 font-semibold text-emerald-800 dark:text-emerald-300"
          >
            <TrendingUp className="h-3.5 w-3.5" aria-hidden />
            {labels.activePositions.replace('{count}', String(metrics.activeCount))}
          </Badge>
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">
            {labels.portfolioValue}
          </p>
          <p className="text-3xl font-semibold tabular-nums tracking-tight text-pine dark:text-white sm:text-4xl">
            {formatInvestUsd(portfolioValue)}
          </p>
          <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-400">
            {metrics.completedCount === 0 && metrics.weightedApr > 0
              ? `${labels.weightedRate} · ${totalReturnDisplay}`
              : labels.totalReturn.replace('{value}', totalReturnDisplay)}
          </p>
        </div>
        <Button asChild size="lg" className="rounded-full px-6">
          <Link href="/deals">
            {labels.browseDeals}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </header>
  )
}
