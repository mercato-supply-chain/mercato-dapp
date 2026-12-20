import Link from 'next/link'
import type { InvestorPortfolio, PortfolioPage } from '@/lib/investments/types'

export type PortfolioSectionLabels = {
  previous: string
  next: string
  pageOf: string
  unavailable: string
  retry: string
  creditPositions: string
  creditEmpty: string
  portfolioTotals: string
  principalAtomic: string
  unitsAtomic: string
  settledAtomic: string
  maturityTotals: string
}

export function portfolioPageHref(
  portfolio: InvestorPortfolio,
  tab: string,
  change: { page?: number; activePage?: number; rwaPage?: number } = {},
) {
  const params = new URLSearchParams({
    tab,
    page: String(change.page ?? portfolio.history.page),
    activePage: String(change.activePage ?? portfolio.activePage.page),
    rwaPage: String(change.rwaPage ?? portfolio.rwaPage.page),
  })
  return `/dashboard/investments?${params}`
}

export function PortfolioSectionError({ href, labels, title }: { href: string; labels: PortfolioSectionLabels; title?: string }) {
  return <p role="alert" className="rounded-xl border border-amber-500/40 bg-amber-50/30 p-4 text-sm">
    {title && <strong>{title}: </strong>}
    {labels.unavailable} <a href={href} className="font-medium underline">{labels.retry}</a>
  </p>
}

export function PortfolioPagination({ portfolio, tab, section, state, labels, title }: {
  portfolio: InvestorPortfolio
  tab: string
  section: 'page' | 'activePage' | 'rwaPage'
  state: PortfolioPage | InvestorPortfolio['history']
  labels: PortfolioSectionLabels
  title: string
}) {
  if (state.error || (state.total <= state.pageSize && state.page === 1)) return null
  const previous = state.page > 1
  const next = state.hasMore
  return <nav aria-label={title} className="flex items-center justify-between gap-4 pt-2 text-sm">
    {previous ? <Link href={portfolioPageHref(portfolio, tab, { [section]: state.page - 1 })}>{labels.previous}</Link>
      : <span aria-disabled="true" className="opacity-40">{labels.previous}</span>}
    <span className="text-xs text-muted-foreground">{labels.pageOf
      .replace('{page}', String(state.page)).replace('{total}', String(Math.max(1, Math.ceil(state.total / state.pageSize))))}</span>
    {next ? <Link href={portfolioPageHref(portfolio, tab, { [section]: state.page + 1 })}>{labels.next}</Link>
      : <span aria-disabled="true" className="opacity-40">{labels.next}</span>}
  </nav>
}
