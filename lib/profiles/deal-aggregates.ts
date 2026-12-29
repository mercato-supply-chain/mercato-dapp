import type { SupabaseClient } from '@supabase/supabase-js'
import { aggregateDealsToStats, type PymeReputationStats } from '@/lib/pyme-reputation'

/**
 * Deal data for the public investor / PyME profile pages.
 *
 * Profile pages only ever render a short list of recent deals, but the headline
 * numbers (totals, active/completed counts, repaid volume, reputation inputs) are
 * computed over the account's full history. The history stays in Postgres: the
 * recent list is capped with `limit`, and the aggregates come from a single-row
 * RPC so neither the response size nor the server-side work grows with it.
 *
 * Requires supabase/migrations/*_profile_deal_aggregates_rpc.sql.
 */

/** Public profile pages render at most this many recent deals. */
export const PROFILE_DEAL_LIST_LIMIT = 10

/** Columns the profile lists render, in one place for both pages. */
const RECENT_DEAL_COLUMNS = 'id, title, product_name, status, amount, created_at'

export type ProfileDealRow = {
  id: string
  title: string
  product_name: string | null
  status: string
  amount: number
  created_at: string | null
}

export type InvestorDealAggregates = {
  totalDeals: number
  totalDeployed: number
  activeDeals: number
  activeVolume: number
  completedDeals: number
}

export type PymeDealAggregates = {
  totalDeals: number
  activeDeals: number
  completedDeals: number
  totalRepaid: number
  /** Deals that ever received funding — denominator for the page completion rate. */
  fundedDeals: number
  /** Reputation inputs, pre-aggregated by the RPC so no deal rows are transferred. */
  reputationStats: PymeReputationStats
}

// A missing aggregate must not turn into a misleading zero. Only derive totals
// from the bounded list when the database confirms it contains the entire history.
type RecentHistory = { deals: ProfileDealRow[]; count: number | null }

export function investorTotalsFromHistory({ deals, count }: RecentHistory): InvestorDealAggregates | null {
  if (count !== deals.length) return null
  const active = deals.filter((row) => row.status === 'funded' || row.status === 'in_progress')
  const volume = (rows: ProfileDealRow[]) => rows.reduce((sum, row) => sum + toNumber(row.amount), 0)
  return {
    totalDeals: count,
    totalDeployed: volume(deals),
    activeDeals: active.length,
    activeVolume: volume(active),
    completedDeals: deals.filter((row) => row.status === 'completed').length,
  }
}

export function pymeTotalsFromHistory({ deals, count }: RecentHistory): PymeDealAggregates | null {
  if (count !== deals.length) return null
  const reputationStats = aggregateDealsToStats(deals)
  const activeDeals = deals.filter((row) => ['funded', 'in_progress', 'milestone_pending'].includes(row.status)).length
  return {
    totalDeals: count,
    activeDeals,
    completedDeals: reputationStats.dealsCompleted,
    totalRepaid: reputationStats.totalRepaid,
    fundedDeals: activeDeals + reputationStats.dealsCompleted,
    reputationStats,
  }
}

function toNumber(value: unknown): number {
  if (value == null) return 0
  const numberValue = Number(value)
  return Number.isFinite(numberValue) ? numberValue : 0
}

function firstRow(data: unknown): Record<string, unknown> | null {
  if (!Array.isArray(data) || data.length === 0) return null
  return (data[0] ?? null) as Record<string, unknown> | null
}

/**
 * Most recent deals for a profile, newest first and capped at `limit`.
 */
export async function fetchRecentProfileDeals(
  supabase: SupabaseClient,
  column: 'investor_id' | 'pyme_id' | 'supplier_id',
  profileId: string,
  limit: number = PROFILE_DEAL_LIST_LIMIT,
): Promise<RecentHistory> {
  const { data, error, count } = await supabase
    .from('deals')
    .select(RECENT_DEAL_COLUMNS, { count: 'exact' })
    .eq(column, profileId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return { deals: (data ?? []) as ProfileDealRow[], count }
}

/**
 * Headline deal numbers for an investor profile.
 */
export async function getInvestorDealAggregates(
  supabase: SupabaseClient,
  investorId: string,
): Promise<InvestorDealAggregates | null> {
  const { data } = await supabase.rpc('investor_profile_deal_summary', {
    p_investor_id: investorId,
  })
  const row = firstRow(data)
  if (!row) return null

  return {
    totalDeals: toNumber(row.total_deals),
    totalDeployed: toNumber(row.total_deployed),
    activeDeals: toNumber(row.active_deals),
    activeVolume: toNumber(row.active_volume),
    completedDeals: toNumber(row.completed_deals),
  }
}

/**
 * Headline deal numbers and reputation inputs for a PyME profile.
 *
 * `reputationStats` is shaped for `computePymeReputation`, so the profile page no
 * longer needs the raw deal rows to score the PyME.
 */
export async function getPymeDealAggregates(
  supabase: SupabaseClient,
  pymeId: string,
): Promise<PymeDealAggregates | null> {
  const { data } = await supabase.rpc('pyme_profile_deal_summary', {
    p_pyme_id: pymeId,
  })
  const row = firstRow(data)
  if (!row) return null

  const totalRepaid = toNumber(row.total_repaid)
  const completedDeals = toNumber(row.completed_deals)

  return {
    totalDeals: toNumber(row.total_deals),
    activeDeals: toNumber(row.active_deals),
    completedDeals,
    totalRepaid,
    fundedDeals: toNumber(row.funded_deals),
    reputationStats: {
      totalRepaid,
      currentDebt: toNumber(row.reputation_current_debt),
      dealsCompleted: completedDeals,
      dealsFunded: toNumber(row.reputation_deals_funded),
      dealsCancelled: toNumber(row.cancelled_deals),
    },
  }
}

/**
 * Share of funded deals that completed, as a whole percentage.
 * Returns null when the PyME has never been funded (rendered as "-").
 */
export function computeCompletionRate(completed: number, funded: number): number | null {
  if (funded <= 0) return null
  return Math.round((completed / funded) * 100)
}
