import { expect, test } from 'bun:test'
import { confirmPositionRelease } from '@/lib/deals/repayment-escrow-commands'
import { syncDealFromIndexer } from '@/lib/deals/repayment-escrow-reconcile'
import type { DealRepository, IndexerPort } from '@/lib/deals/repayment-escrow-types'
import { DEFAULT_REPAYMENT_RETRY_POLICY } from '@/lib/deals/repayment-retry'

const receipt = { positionId: 'position', amountAtomic: '39480000', txHash: 'hash' }
const wait = async () => {}

test('delayed RPC availability retries the same release receipt', async () => {
  const bodies: unknown[] = []
  await confirmPositionRelease(receipt, wait, async (url, init) => {
    expect(url).toBe('/api/rwa/repayment/confirm')
    bodies.push(init.body)
    return new Response(null, { status: bodies.length === 1 ? 404 : 200 })
  })
  expect(bodies).toEqual([JSON.stringify(receipt), JSON.stringify(receipt)])
})

test('a rejected position is not retried and keeps the hash for reconciliation', async () => {
  let attempts = 0
  await expect(confirmPositionRelease(receipt, wait, async () => {
    attempts++
    return new Response(null, { status: 409 })
  })).rejects.toThrow(/transaction hash/)
  expect(attempts).toBe(1)
})

async function refresh(rwa: boolean, released: boolean) {
  const writes: Record<string, unknown>[] = []
  const milestones = [
    { index: 0, description: 'First', amount: 4, released: false, positionId: 'a' },
    { index: 1, description: 'Second', amount: 6, released: false, positionId: 'b' },
  ]
  const deals: DealRepository = {
    async getRepaymentSnapshot() {
      return { rwa, total: 10, contractId: 'escrow', status: 'funding', milestones }
    },
    async updateDeal(_, patch) { writes.push(patch) },
    async resolveInvestorWallet() { return null },
    async getRepaymentDueAt() { return null },
  }
  const indexer: IndexerPort = {
    async getByContractId() {
      return {
        milestones: milestones.map(({ amount }) => ({ amount, flags: { released } })),
      } as Awaited<ReturnType<IndexerPort['getByContractId']>>
    },
    async getBalance() { return released ? 0 : 10 },
    async getBySigner() { return [] },
  }
  const result = await syncDealFromIndexer(
    indexer, deals, wait, DEFAULT_REPAYMENT_RETRY_POLICY, 'deal', 'escrow',
  )
  return { result, writes, milestones }
}

test('an indexer refresh preserves frozen position bindings when the buyer funds', async () => {
  const { writes, result, milestones } = await refresh(true, false)
  expect(writes).toEqual([{ repayment_status: 'ready_to_release' }])
  expect(result.milestones).toEqual(milestones)
})

test('indexer flags cannot close a pool deal before verified position payouts', async () => {
  const { writes, result, milestones } = await refresh(true, true)
  expect(writes).toEqual([])
  expect(result.milestones).toEqual(milestones)
  expect(result.status).toBe('funding')
})

test('direct deals still complete when all indexed milestones are released', async () => {
  const { writes, result } = await refresh(false, true)
  expect(writes[0].status).toBe('completed')
  expect(result.status).toBe('released')
})
