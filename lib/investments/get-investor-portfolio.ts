import type { SupabaseClient } from '@supabase/supabase-js'
import type { InvestorDeal, PortfolioPage, RwaPortfolioPosition } from './types'
import { buildInvestorPortfolio, parsePortfolioRollups } from './portfolio-metrics'

const DEAL_COLUMNS = `id, title, product_name, status, amount, contribution_amount, interest_rate, term_days,
   created_at, funded_at, pyme_id, escrow_contract_address,
   pyme:profiles!deals_pyme_id_fkey(company_name, full_name, contact_name)`

const ACTIVE_STATUSES = ['funded', 'in_progress']
const DEFAULT_PAGE_SIZE = 10
export const MAX_PORTFOLIO_PAGE_SIZE = 50

export function portfolioPageNumber(value: number | undefined): number {
  return Number.isSafeInteger(value) && value! > 0 && value! <= 1_000_000 ? value! : 1
}

function pageState(page: number, pageSize: number, total: number, error: boolean): PortfolioPage {
  return { page, pageSize, total, hasMore: page * pageSize < total, error }
}

// PostgREST normally resolves an error response; transport failures may reject instead.
async function readSection<T>(query: PromiseLike<T>): Promise<T | { data: null; count: null; error: true }> {
  try {
    return await query
  } catch {
    return { data: null, count: null, error: true }
  }
}

export async function getInvestorPortfolio(
  supabase: SupabaseClient,
  userId: string,
  profile: {
    user_type?: string | null
    full_name?: string | null
    company_name?: string | null
    contact_name?: string | null
  } | null,
  labels: { smbFallback: string; dealFallbackTitle: string },
  pagination: { page?: number; pageSize?: number; activePage?: number; rwaPage?: number } = {},
) {
  if (profile?.user_type !== 'investor') {
    return null
  }

  const page = portfolioPageNumber(pagination.page)
  const activePage = portfolioPageNumber(pagination.activePage)
  const rwaPage = portfolioPageNumber(pagination.rwaPage)
  const pageSize = Number.isSafeInteger(pagination.pageSize) && pagination.pageSize! > 0
    ? Math.min(pagination.pageSize!, MAX_PORTFOLIO_PAGE_SIZE) : DEFAULT_PAGE_SIZE
  const range = (p: number): [number, number] => [(p - 1) * pageSize, p * pageSize - 1]

  const [summaryResult, rollupResult, activeResult, historyResult, rwaResult] = await Promise.all([
    readSection(supabase.rpc('get_investor_portfolio_summary', { p_investor_id: userId })),
    readSection(supabase.rpc('get_investor_portfolio_rollups', { p_investor_id: userId })),
    readSection(supabase.from('deals').select(DEAL_COLUMNS, { count: 'exact' })
      .eq('investor_id', userId).in('status', ACTIVE_STATUSES)
      .order('funded_at', { ascending: false }).order('id', { ascending: true })
      .range(...range(activePage))),
    readSection(supabase.from('deals').select(DEAL_COLUMNS, { count: 'exact' })
      .eq('investor_id', userId).not('status', 'in', `(${ACTIVE_STATUSES.join(',')})`)
      .order('funded_at', { ascending: false }).order('id', { ascending: true })
      .range(...range(page))),
    readSection(supabase.from('rwa_investor_positions')
      .select('id, credit_asset_id, confirmed_principal_atomic, units_atomic, state, investor_wallet', { count: 'exact' })
      .eq('investor_profile_id', userId).order('id', { ascending: true }).range(...range(rwaPage))),
  ])

  const summary = summaryResult.data?.[0]
  // Required KPIs must never silently become zero or redirect an authorized investor.
  if (summaryResult.error || !summary) throw new Error('Investor portfolio summary unavailable')
  const rollups = rollupResult.error || !rollupResult.data?.[0] ? null
    : parsePortfolioRollups(rollupResult.data[0], labels)

  const displayName = profile?.company_name || profile?.full_name || profile?.contact_name || null
  const portfolio = buildInvestorPortfolio({
    activeDeals: (activeResult.error ? [] : activeResult.data ?? []) as InvestorDeal[],
    historyDeals: (historyResult.error ? [] : historyResult.data ?? []) as InvestorDeal[],
    historyTotal: historyResult.count ?? 0,
    page,
    pageSize,
    summary,
    rollups,
    displayName,
    smbFallback: labels.smbFallback,
    dealFallbackTitle: labels.dealFallbackTitle,
  })

  const rwaPositions: RwaPortfolioPosition[] = (rwaResult.error ? [] : rwaResult.data ?? []).map((row) => ({
    id: String(row.id),
    creditAssetId: String(row.credit_asset_id),
    principalAtomic: String(row.confirmed_principal_atomic),
    unitsAtomic: String(row.units_atomic),
    settledAtomic: row.state === 'settled' ? String(row.confirmed_principal_atomic) : '0',
    state: String(row.state),
    wallet: String(row.investor_wallet),
  }))

  return {
    ...portfolio, rwaPositions,
    activePage: pageState(activePage, pageSize, activeResult.count ?? 0, !!activeResult.error),
    rwaPage: pageState(rwaPage, pageSize, rwaResult.count ?? 0, !!rwaResult.error),
    history: { ...portfolio.history, error: !!historyResult.error },
    rowCounts: {
      summary: summaryResult.data?.length ?? 0, rollups: rollupResult.data?.length ?? 0,
      active: activeResult.data?.length ?? 0, history: historyResult.data?.length ?? 0,
      rwa: rwaResult.data?.length ?? 0,
    },
  }
}
