import { normalizeUSDC } from '@/lib/format'
import type {
  EnrichedInvestorDeal,
  InvestorDeal,
  InvestorPortfolio,
  PortfolioBucket,
  PortfolioMetrics,
  PortfolioRollups,
} from './types'

export function expectedYield(amount: number, rate: number, termDays: number): number {
  if (termDays <= 0 || rate <= 0) return 0
  return normalizeUSDC(amount * (rate / 100))
}

export function accruedYield(amount: number, rate: number, fundedAt: string | null, termDays: number): number {
  if (!fundedAt || termDays <= 0 || rate <= 0) return 0
  const start = new Date(fundedAt).getTime()
  const elapsedMs = Math.max(0, Date.now() - start)
  const daysElapsed = Math.min(termDays, elapsedMs / 86_400_000)
  return normalizeUSDC(amount * (rate / 100) * (daysElapsed / termDays))
}

export function termProgress(fundedAt: string | null, termDays: number | null): EnrichedInvestorDeal['termProgress'] {
  if (!fundedAt || !termDays || termDays <= 0) {
    return { percent: 0, daysElapsed: 0, daysRemaining: termDays ?? 0, maturityDate: null }
  }
  const start = new Date(fundedAt).getTime()
  const now = Date.now()
  const total = termDays * 86_400_000
  const elapsed = Math.max(0, now - start)
  const daysElapsed = Math.floor(elapsed / 86_400_000)
  const daysRemaining = Math.max(0, termDays - daysElapsed)
  const percent = Math.min(1, elapsed / total)
  const maturityDate = new Date(start + total)
  return { percent, daysElapsed, daysRemaining, maturityDate }
}

export function smbName(
  pyme: InvestorDeal['pyme'],
  fallback: string,
): string {
  return pyme?.company_name || pyme?.full_name || pyme?.contact_name || fallback
}

function bucketForStatus(status: string): PortfolioBucket {
  if (status === 'funded' || status === 'in_progress') return 'active'
  if (status === 'completed') return 'completed'
  return 'other'
}

type RawSummary = {
  total_deployed: number
  active_capital: number
  completed_principal: number
  pending_yield_at_maturity: number
  accrued_yield: number
  realized_yield: number
  weighted_apr: number
  deal_count: number
  active_count: number
  completed_count: number
  open_escrows_by_smb: Record<string, number>
}

function enrichDeal(
  d: InvestorDeal,
  smbFallback: string,
  dealFallbackTitle: string,
  openEscrowsBySmb: Record<string, number>,
): EnrichedInvestorDeal {
  // Use contribution_amount when available to avoid double-counting in
  // multi-investor scenarios. Fall back to amount for legacy single-investor deals.
  const amountNum = Number(d.contribution_amount ?? d.amount)
  const fullDealAmount = Number(d.amount)
  const apr = Number(d.interest_rate ?? 0)
  const termDays = Number(d.term_days ?? 0)
  const bucket = bucketForStatus(d.status)
  const shareOfDeal = fullDealAmount > 0 ? amountNum / fullDealAmount : 1

  return {
    ...d,
    bucket,
    displayTitle: d.product_name || d.title || dealFallbackTitle,
    smbName: smbName(d.pyme, smbFallback),
    amountNum,
    apr,
    termDays,
    expectedYield: expectedYield(amountNum, apr, termDays),
    accruedYield: bucket === 'active' ? accruedYield(amountNum, apr, d.funded_at, termDays) : 0,
    termProgress: termProgress(d.funded_at, d.term_days),
    openEscrowsWithSmb: d.pyme_id ? (openEscrowsBySmb[d.pyme_id] ?? 0) : 0,
    shareOfDeal,
  }
}

export function buildInvestorPortfolio(args: {
  activeDeals: InvestorDeal[]
  historyDeals: InvestorDeal[]
  historyTotal: number
  page: number
  pageSize: number
  summary: RawSummary
  displayName: string | null
  smbFallback: string
  dealFallbackTitle: string
  rollups: PortfolioRollups | null
}): InvestorPortfolio {
  const openEscrowsBySmb = args.summary.open_escrows_by_smb ?? {}
  const enrich = (d: InvestorDeal) => enrichDeal(d, args.smbFallback, args.dealFallbackTitle, openEscrowsBySmb)

  const active = args.activeDeals.map(enrich)
  const history = args.historyDeals.map(enrich)
  const completed = history.filter((d) => d.bucket === 'completed')
  const other = history.filter((d) => d.bucket === 'other')

  const s = args.summary
  const metrics: PortfolioMetrics = {
    totalDeployed: Number(s.total_deployed),
    activeCapital: Number(s.active_capital),
    completedPrincipal: Number(s.completed_principal),
    pendingYieldAtMaturity: Number(s.pending_yield_at_maturity),
    accruedYield: Number(s.accrued_yield),
    realizedYield: Number(s.realized_yield),
    weightedApr: Number(s.weighted_apr),
    netReturnPercent:
      Number(s.completed_principal) > 0 ? (Number(s.realized_yield) / Number(s.completed_principal)) * 100 : 0,
    dealCount: s.deal_count,
    activeCount: s.active_count,
    completedCount: s.completed_count,
  }

  return {
    active,
    completed,
    other,
    metrics,
    allocation: args.rollups?.allocation ?? [],
    maturities: args.rollups?.maturities ?? [],
    openEscrowsBySmb,
    displayName: args.displayName,
    history: {
      deals: history,
      page: args.page,
      pageSize: args.pageSize,
      total: args.historyTotal,
      hasMore: args.page * args.pageSize < args.historyTotal,
    },
    rwaPositions: [],
    activePage: { page: 1, pageSize: 10, total: s.active_count, hasMore: false, error: false },
    rwaPage: { page: 1, pageSize: 10, total: args.rollups?.rwaTotal ?? 0, hasMore: false, error: false },
    rollups: args.rollups,
    rowCounts: { summary: 1, rollups: args.rollups ? 1 : 0, active: active.length, history: history.length, rwa: 0 },
  }
}

export type RawPortfolioRollups = {
  allocation: Array<{ id: string; label: string | null; amount: number; percent: number; dealCount: number }>
  maturities: Array<{ id: string; title: string | null; smb_name: string | null; principal: number; interest_rate: number | null; term_days: number; maturity_date: string }>
  maturity_principal: number
  maturity_yield: number
  rwa_total: number
  rwa_principal_atomic: string
  rwa_units_atomic: string
  rwa_settled_atomic: string
}

export function parsePortfolioRollups(
  raw: RawPortfolioRollups,
  labels: { smbFallback: string; dealFallbackTitle: string },
): PortfolioRollups {
  return {
    allocation: raw.allocation.map((slice) => ({ ...slice, label: slice.label || labels.smbFallback })),
    maturities: raw.maturities.map((event) => ({
      dealId: event.id,
      title: event.title || labels.dealFallbackTitle,
      smbName: event.smb_name || labels.smbFallback,
      principal: Number(event.principal),
      expectedYield: expectedYield(Number(event.principal), Number(event.interest_rate ?? 0), event.term_days),
      maturityDate: new Date(event.maturity_date),
      daysUntil: Math.ceil((new Date(event.maturity_date).getTime() - Date.now()) / 86_400_000),
    })),
    maturityPrincipal: Number(raw.maturity_principal),
    maturityYield: Number(raw.maturity_yield),
    rwaTotal: Number(raw.rwa_total),
    rwaPrincipalAtomic: raw.rwa_principal_atomic,
    rwaUnitsAtomic: raw.rwa_units_atomic,
    rwaSettledAtomic: raw.rwa_settled_atomic,
  }
}

export function formatInvestUsd(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}
