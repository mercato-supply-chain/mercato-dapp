import { getAdminQueueData } from '@/lib/admin/get-admin-queue-data'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { AdminApprovalPreview, DashboardDealRow, DashboardPayload } from './types'

/**
 * Thrown when a required dashboard query returns an error. Surfacing this lets
 * the route-level error boundary show a retryable failure instead of rendering
 * misleading zero totals.
 */
export class DashboardQueryError extends Error {
  readonly operation: string
  readonly code: string | null

  constructor(operation: string, cause: { code?: string | null; message?: string | null }) {
    super(`Dashboard query failed: ${operation}`)
    this.name = 'DashboardQueryError'
    this.operation = operation
    this.code = cause.code ?? null
    // Structured, non-sensitive diagnostic: operation name and error code only.
    console.error(
      JSON.stringify({
        event: 'dashboard_query_failed',
        operation,
        code: cause.code ?? null,
      }),
    )
  }
}

/**
 * Unwraps a Supabase-style response. Throws when the response carries an error,
 * so a failed query can never be mistaken for valid zero or empty data.
 */
function unwrap<T>(
  operation: string,
  response: { data: T | null; error: { code?: string | null; message?: string | null } | null },
): T | null {
  if (response.error) {
    throw new DashboardQueryError(operation, response.error)
  }
  return response.data
}

/** Unwraps a count response. Returns a real number or throws on error. */
function unwrapCount(
  operation: string,
  response: { count: number | null; error: { code?: string | null; message?: string | null } | null },
): number {
  if (response.error) {
    throw new DashboardQueryError(operation, response.error)
  }
  return response.count ?? 0
}

export async function getDashboardData(
  supabase: SupabaseClient,
  userId: string,
  profile: {
    full_name?: string | null
    contact_name?: string | null
    company_name?: string | null
    user_type?: string | null
  } | null,
  userEmail: string | undefined,
  companyFilterId: string | null,
): Promise<DashboardPayload> {
  const userType = profile?.user_type || 'pyme'
  const fullName = profile?.full_name || profile?.contact_name || userEmail || ''
  const companyName = profile?.company_name

  let deals: DashboardDealRow[] = []
  let supplierCompanies: {
    id: string
    company_name: string | null
    logo_url: string | null
  }[] = []
  let adminStats: DashboardPayload['adminStats'] = null
  let adminApprovalPreview: AdminApprovalPreview[] = []
  let roleStats: DashboardPayload['roleStats'] = null

  if (userType === 'pyme') {
    const [dealsRes, totalRes, activeRes, completedRes, seekingRes] = await Promise.all([
      supabase
        .from('deals')
        .select(
          'id, title, product_name, description, status, amount, term_days, interest_rate, created_at, funded_at, milestones(id, status)',
        )
        .eq('pyme_id', userId)
        .order('created_at', { ascending: false })
        .limit(8),
      supabase.from('deals').select('*', { count: 'exact', head: true }).eq('pyme_id', userId),
      supabase
        .from('deals')
        .select('*', { count: 'exact', head: true })
        .eq('pyme_id', userId)
        .in('status', ['funded', 'in_progress']),
      supabase.from('deals').select('*', { count: 'exact', head: true }).eq('pyme_id', userId).eq('status', 'completed'),
      supabase
        .from('deals')
        .select('*', { count: 'exact', head: true })
        .eq('pyme_id', userId)
        .eq('status', 'seeking_funding'),
    ])
    deals = (unwrap('pyme.deals', dealsRes) ?? []) as DashboardDealRow[]
    roleStats = {
      total: unwrapCount('pyme.total', totalRes),
      active: unwrapCount('pyme.active', activeRes),
      completed: unwrapCount('pyme.completed', completedRes),
      seekingFunding: unwrapCount('pyme.seeking', seekingRes),
    }
  } else if (userType === 'investor') {
    const [dealsRes, totalRes, activeRes, completedRes] = await Promise.all([
      supabase
        .from('deals')
        .select(
          'id, title, product_name, status, amount, term_days, interest_rate, created_at, funded_at, pyme:profiles!deals_pyme_id_fkey(company_name, full_name, contact_name)',
        )
        .eq('investor_id', userId)
        .order('created_at', { ascending: false })
        .limit(8),
      supabase.from('deals').select('*', { count: 'exact', head: true }).eq('investor_id', userId),
      supabase
        .from('deals')
        .select('*', { count: 'exact', head: true })
        .eq('investor_id', userId)
        .in('status', ['funded', 'in_progress']),
      supabase.from('deals').select('*', { count: 'exact', head: true }).eq('investor_id', userId).eq('status', 'completed'),
    ])
    deals = (unwrap('investor.deals', dealsRes) ?? []) as DashboardDealRow[]
    roleStats = {
      total: unwrapCount('investor.total', totalRes),
      active: unwrapCount('investor.active', activeRes),
      completed: unwrapCount('investor.completed', completedRes),
    }
  } else if (userType === 'supplier') {
    const myCompaniesRes = await supabase
      .from('supplier_companies')
      .select('id, company_name, logo_url')
      .eq('owner_id', userId)
    const myCompanies = unwrap('supplier.companies', myCompaniesRes) ?? []
    supplierCompanies = myCompanies.map((c) => ({
      id: c.id,
      company_name: c.company_name,
      logo_url: (c as { logo_url?: string | null }).logo_url ?? null,
    }))
    const companyIds = supplierCompanies.map((c) => c.id)

    if (companyIds.length > 0) {
      const filterByCompany =
        companyFilterId && companyIds.includes(companyFilterId) ? companyFilterId : null
      const dealsBase = filterByCompany
        ? supabase.from('deals').select('*', { count: 'exact', head: true }).eq('supplier_id', filterByCompany)
        : supabase.from('deals').select('*', { count: 'exact', head: true }).in('supplier_id', companyIds)

      const [dealsRes, totalRes, activeRes, completedRes] = await Promise.all([
        (filterByCompany
          ? supabase
              .from('deals')
              .select(
                'id, title, product_name, status, amount, term_days, interest_rate, created_at, funded_at, pyme:profiles!deals_pyme_id_fkey(company_name, full_name, contact_name), supplier:supplier_companies(company_name, full_name, contact_name, logo_url)',
              )
              .eq('supplier_id', filterByCompany)
          : supabase
              .from('deals')
              .select(
                'id, title, product_name, status, amount, term_days, interest_rate, created_at, funded_at, pyme:profiles!deals_pyme_id_fkey(company_name, full_name, contact_name), supplier:supplier_companies(company_name, full_name, contact_name, logo_url)',
              )
              .in('supplier_id', companyIds)
        )
          .order('created_at', { ascending: false })
          .limit(10),
        dealsBase,
        (filterByCompany
          ? supabase.from('deals').select('*', { count: 'exact', head: true }).eq('supplier_id', filterByCompany)
          : supabase.from('deals').select('*', { count: 'exact', head: true }).in('supplier_id', companyIds)
        ).in('status', ['funded', 'in_progress']),
        (filterByCompany
          ? supabase.from('deals').select('*', { count: 'exact', head: true }).eq('supplier_id', filterByCompany)
          : supabase.from('deals').select('*', { count: 'exact', head: true }).in('supplier_id', companyIds)
        ).eq('status', 'completed'),
      ])
      deals = (unwrap('supplier.deals', dealsRes) ?? []) as DashboardDealRow[]
      const total = unwrapCount('supplier.total', totalRes)
      const active = unwrapCount('supplier.active', activeRes)
      const completed = unwrapCount('supplier.completed', completedRes)

      const supplierDealsRes = filterByCompany
        ? await supabase.from('deals').select('id').eq('supplier_id', filterByCompany)
        : await supabase.from('deals').select('id').in('supplier_id', companyIds)
      const supplierDealRows = unwrap('supplier.dealIds', supplierDealsRes) ?? []
      const supplierDealIds = supplierDealRows.map((d) => d.id)
      let pendingDeliveries = 0
      if (supplierDealIds.length > 0) {
        const milestonesRes = await supabase
          .from('milestones')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'in_progress')
          .in('deal_id', supplierDealIds)
        pendingDeliveries = unwrapCount('supplier.pendingDeliveries', milestonesRes)
      }

      roleStats = {
        total,
        active,
        completed,
        pendingDeliveries,
      }

    }
  } else if (userType === 'admin') {
    const vaultConfigured = Boolean(
      process.env.NEXT_PUBLIC_DEFINDEX_VAULT_ADDRESS?.trim() ||
        process.env.NEXT_PUBLIC_MERCATO_DEFINDEX_VAULT_ADDRESS?.trim() ||
        process.env.MERCATO_DEFINDEX_VAULT_ADDRESS?.trim(),
    )

    const [
      totalDealsRes,
      seekingFundingRes,
      fundedRes,
      inProgressRes,
      completedRes,
      recentDealsRes,
      pendingApprovalsRes,
      escrowDealsRes,
      pymeCountRes,
      investorCountRes,
      supplierCountRes,
      supplierCompanyCountRes,
      volumeRowsRes,
      queue,
    ] = await Promise.all([
      supabase.from('deals').select('*', { count: 'exact', head: true }),
      supabase.from('deals').select('*', { count: 'exact', head: true }).eq('status', 'seeking_funding'),
      supabase.from('deals').select('*', { count: 'exact', head: true }).eq('status', 'funded'),
      supabase.from('deals').select('*', { count: 'exact', head: true }).eq('status', 'in_progress'),
      supabase.from('deals').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
      supabase
        .from('deals')
        .select(
          'id, title, product_name, status, amount, term_days, interest_rate, created_at, funded_at, pyme:profiles!deals_pyme_id_fkey(company_name, full_name, contact_name), supplier:supplier_companies(company_name, full_name, contact_name, logo_url), investor:profiles!deals_investor_id_fkey(company_name, full_name, contact_name)',
        )
        .order('created_at', { ascending: false })
        .limit(10),
      supabase.from('milestones').select('*', { count: 'exact', head: true }).eq('status', 'in_progress'),
      supabase.from('deals').select('*', { count: 'exact', head: true }).not('escrow_contract_address', 'is', null),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('user_type', 'pyme'),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('user_type', 'investor'),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('user_type', 'supplier'),
      supabase.from('supplier_companies').select('*', { count: 'exact', head: true }),
      supabase.from('deals').select('amount, status').in('status', ['funded', 'in_progress', 'completed']),
      getAdminQueueData(supabase),
    ])

    const totalDeals = unwrapCount('admin.totalDeals', totalDealsRes)
    const seekingFunding = unwrapCount('admin.seekingFunding', seekingFundingRes)
    const fundedCount = unwrapCount('admin.funded', fundedRes)
    const inProgressCount = unwrapCount('admin.inProgress', inProgressRes)
    const completedCount = unwrapCount('admin.completed', completedRes)
    const recentDeals = unwrap('admin.recentDeals', recentDealsRes)
    const pendingApprovals = unwrapCount('admin.pendingApprovals', pendingApprovalsRes)
    const escrowDeals = unwrapCount('admin.escrowDeals', escrowDealsRes)
    const pymeCount = unwrapCount('admin.pymeCount', pymeCountRes)
    const investorCount = unwrapCount('admin.investorCount', investorCountRes)
    const supplierCount = unwrapCount('admin.supplierCount', supplierCountRes)
    const supplierCompanyCount = unwrapCount('admin.supplierCompanyCount', supplierCompanyCountRes)
    const volumeRows = unwrap('admin.volumeRows', volumeRowsRes) ?? []
    // Fulfillment milestones are separate from the repayment queues admins act on.
    const pendingEscrowApprovals = queue.createEscrowItems.length + queue.items.length
    const releaseQueue = queue.releaseFallbackItems.length
    adminApprovalPreview = queue.items.slice(0, 5).map(item => ({
      milestoneId: item.milestoneId,
      dealId: item.dealId,
      dealTitle: item.dealProductName || item.dealTitle,
      milestoneTitle: item.milestoneTitle,
      pymeName: item.pymeName,
      supplierName: item.supplierName,
      amount: item.milestoneAmount,
    }))

    const totalVolume = volumeRows.reduce((sum, row) => sum + Number(row.amount ?? 0), 0)
    const activeVolume = volumeRows
      .filter((row) => row.status === 'funded' || row.status === 'in_progress')
      .reduce((sum, row) => sum + Number(row.amount ?? 0), 0)

    deals = (recentDeals || []) as DashboardDealRow[]
    adminStats = {
      totalDeals,
      seekingFunding,
      activeDeals: fundedCount + inProgressCount,
      completedDeals: completedCount,
      pendingApprovals,
      pendingEscrowApprovals,
      releaseQueue,
      escrowDeals,
      totalVolume,
      activeVolume,
      pymeCount,
      investorCount,
      supplierCount,
      supplierCompanyCount,
      vaultConfigured,
    }
  }

  return {
    profile: { fullName, companyName, userType },
    deals,
    companyFilterId,
    supplierCompanies,
    roleStats,
    adminStats,
    adminApprovalPreview,
  }
}
