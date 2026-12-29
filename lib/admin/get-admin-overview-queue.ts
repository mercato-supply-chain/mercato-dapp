import type { SupabaseClient } from '@supabase/supabase-js'
import { mapAdminQueueData, type DealRow } from './map-admin-queue-data'
import { REPAYMENT_QUEUE_DEAL_SELECT } from './repayment-queue-select'

/** Preserve overview totals independently of the paginated route loaders. */
export async function getAdminOverviewQueue(supabase: SupabaseClient) {
  const [create, release] = await Promise.all([
    supabase.from('deals').select(REPAYMENT_QUEUE_DEAL_SELECT)
      .in('status', ['funded', 'in_progress'])
      .in('repayment_status', ['none', 'order_confirmed'])
      .is('escrow_contract_address', null)
      .not('investor_id', 'is', null),
    supabase.from('deals').select(REPAYMENT_QUEUE_DEAL_SELECT)
      .in('repayment_status', ['ready_to_release', 'funded', 'partially_released', 'funding', 'escrow_initialized'])
      .not('escrow_contract_address', 'is', null),
  ])
  if (create.error || release.error) {
    throw new Error('Unable to load the repayment queues', { cause: create.error || release.error })
  }
  const byDate = (a: DealRow, b: DealRow) => (b.created_at ?? '').localeCompare(a.created_at ?? '')
  return mapAdminQueueData(
    ((create.data ?? []) as DealRow[]).sort(byDate),
    ((release.data ?? []) as DealRow[]).sort(byDate),
  )
}
