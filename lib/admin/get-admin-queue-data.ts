import type { SupabaseClient } from '@supabase/supabase-js'
import type { AdminQueueData, AdminQueueFilters } from './types'
import { REPAYMENT_QUEUE_DEAL_SELECT } from './repayment-queue-select'
import { ADMIN_QUEUE_PAGE_SIZE, normalizeQueuePage } from './queue-pagination'
import { mapAdminQueueData, type DealRow } from './map-admin-queue-data'

function eligibleDeals(supabase: SupabaseClient, queue: AdminQueueFilters['queue'], head: boolean) {
  let query = supabase.from('deals').select(REPAYMENT_QUEUE_DEAL_SELECT, { count: 'exact', head })
  if (queue === 'approvals') {
    query = query.or(
      'and(status.in.(funded,in_progress),repayment_status.in.(none,order_confirmed),escrow_contract_address.is.null,investor_id.not.is.null),' +
        'and(repayment_status.in.(ready_to_release,funded,partially_released,funding,escrow_initialized),escrow_contract_address.not.is.null)',
    )
  } else {
    query = query
      .in('repayment_status', ['ready_to_release', 'funded'])
      .not('escrow_contract_address', 'is', null)
  }
  return query
}

// The navigation badges count eligible deals, without fetching their milestones.
export async function getAdminQueueCount(supabase: SupabaseClient, queue: AdminQueueFilters['queue']) {
  const { count, error } = await eligibleDeals(supabase, queue, true)
  return error ? undefined : (count ?? undefined)
}

export async function getAdminQueueData(
  supabase: SupabaseClient,
  filters: AdminQueueFilters,
): Promise<AdminQueueData> {
  const companyFilter = filters.company ?? null
  const sortOrder = filters.sort === 'oldest' ? 'oldest' : 'newest'
  const requestedPage = normalizeQueuePage(filters.page)
  const queue = filters.queue

  // Approvals includes both escrow creation and ongoing repayment management.
  // Releases needs only ready/funded escrows. Apply eligibility before paging.
  const makeQuery = (head = false) => {
    let query = eligibleDeals(supabase, queue, head)
    if (companyFilter?.startsWith('pyme:')) {
      query = query.eq('pyme_id', companyFilter.slice(5))
    } else if (companyFilter?.startsWith('supplier:')) {
      query = query.eq('supplier_id', companyFilter.slice(9))
    }
    return query
      .order('created_at', { ascending: sortOrder === 'oldest', nullsFirst: sortOrder === 'oldest' })
      .order('id', { ascending: sortOrder === 'oldest' })
  }
  const readPage = (page: number) =>
    makeQuery().range((page - 1) * ADMIN_QUEUE_PAGE_SIZE, page * ADMIN_QUEUE_PAGE_SIZE - 1)
  let result = await readPage(requestedPage)
  // PostgREST returns 416 (rather than an empty array) for an offset past
  // the last row. Count only in that case, then reload the last valid page.
  let total = result.count ?? 0
  if (result.error?.code === 'PGRST103') {
    const countResult = await makeQuery(true)
    if (countResult.error) throw new Error('Unable to load admin queue', { cause: countResult.error })
    total = countResult.count ?? 0
  } else if (result.error) {
    throw new Error('Unable to load admin queue', { cause: result.error })
  }
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / ADMIN_QUEUE_PAGE_SIZE)))
  // A completed action can remove the last deal on the active page.
  if (page !== requestedPage) {
    result = await readPage(page)
    if (result.error) throw new Error('Unable to load admin queue', { cause: result.error })
  }
  const rows = (result.data ?? []) as DealRow[]
  const createList =
    queue === 'approvals' ? rows.filter((deal) => deal.escrow_contract_address === null) : []
  const releaseList = rows.filter((deal) => deal.escrow_contract_address !== null)

  return {
    ...(await mapAdminQueueData(createList, releaseList, companyFilter, sortOrder)),
    page,
    pageSize: ADMIN_QUEUE_PAGE_SIZE,
    total,
  }
}
