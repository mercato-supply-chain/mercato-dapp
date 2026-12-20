import { describe, test } from 'bun:test'
import assert from 'node:assert/strict'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getInvestorPortfolio } from '@/lib/investments/get-investor-portfolio'

const profile = { user_type: 'investor' }
const labels = { smbFallback: 'SMB', dealFallbackTitle: 'Deal' }
const summary = { total_deployed: 750000, active_capital: 750000, completed_principal: 0,
  pending_yield_at_maturity: 37500, accrued_yield: 0, realized_yield: 0, weighted_apr: 5,
  deal_count: 1250, active_count: 1250, completed_count: 0, open_escrows_by_smb: {} }
const rollups = { allocation: [{ id: 'smb', label: 'Full portfolio', amount: 750000, percent: 100, dealCount: 1250 }],
  maturities: [{ id: 'earliest-not-on-page', title: 'Earliest', smb_name: 'SMB', principal: 600,
    interest_rate: 5, term_days: 30, maturity_date: '2027-01-01T00:00:00Z' }],
  maturity_principal: 750000, maturity_yield: 37500, rwa_total: 1120,
  rwa_principal_atomic: '10088063165309911040', rwa_units_atomic: '1120', rwa_settled_atomic: '0' }

type Row = Record<string, unknown>
type Request = { table: string; filters: Record<string, unknown>; order: string[]; range?: [number, number] }

function fixture(failure?: string, rejected = false) {
  const requests: Request[] = []
  const totals: Record<string, number> = { active: 1250, history: 25, rwa: 1120 }
  const rpc = (name: string, params: { p_investor_id: string }) => {
    requests.push({ table: name, filters: params, order: [] })
    if (failure === name) return rejected ? Promise.reject(new Error('offline')) : Promise.resolve({ data: null, error: { message: 'failed' } })
    return Promise.resolve({ data: [name.endsWith('summary') ? summary : rollups], error: null })
  }
  const from = (table: string) => {
    const request: Request = { table, filters: {}, order: [] }
    requests.push(request)
    let section = table === 'deals' ? 'active' : 'rwa'
    const query = {
      select(_columns: string, options: { count: string }) { assert.equal(options.count, 'exact'); return query },
      eq(key: string, value: unknown) { request.filters[key] = value; return query },
      in(key: string, value: unknown) { request.filters[key] = value; return query },
      not(key: string, _operator: string, value: unknown) { request.filters[key] = value; section = 'history'; return query },
      order(key: string) { request.order.push(key); return query },
      range(start: number, end: number) { request.range = [start, end]; return query },
      then(resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) {
        if (failure === section) return rejected ? Promise.reject(new Error('offline')).then(resolve, reject)
          : Promise.resolve({ data: null, count: null, error: { message: 'failed' } }).then(resolve, reject)
        assert.ok(request.range, 'Every table request must be bounded')
        const [start, end] = request.range
        const owner = request.filters.investor_id ?? request.filters.investor_profile_id
        const data: Row[] = Array.from({ length: Math.max(0, Math.min(end + 1, totals[section]) - start) }, (_, offset) => {
          const id = `${owner}-${section}-${start + offset}`
          return section === 'rwa' ? { id, credit_asset_id: id, confirmed_principal_atomic: '9007199254740993',
            units_atomic: '1', state: 'active', investor_wallet: `${owner}-wallet` }
            : { id, title: id, product_name: null, status: section === 'active' ? 'funded' : 'completed',
              amount: 1000, contribution_amount: 600, interest_rate: 5, term_days: 30,
              created_at: null, funded_at: '2026-12-01T00:00:00Z', pyme_id: 'smb', escrow_contract_address: null }
        })
        return Promise.resolve({ data, count: totals[section], error: null }).then(resolve, reject)
      },
    }
    return query
  }
  return { supabase: { rpc, from } as unknown as SupabaseClient, requests }
}

describe('bounded investor portfolio reads', () => {
  test('bounds every request and keeps independent rollups across all three pages above the API cap', async () => {
    const { supabase, requests } = fixture()
    const result = await getInvestorPortfolio(supabase, 'investor-a', profile, labels, { activePage: 125, rwaPage: 112, page: 3 })
    assert.ok(result)
    assert.equal(result.active[0].id, 'investor-a-active-1240')
    assert.equal(result.rwaPositions[0].id, 'investor-a-rwa-1110')
    assert.equal(result.history.deals.length, 5)
    assert.deepEqual(result.rowCounts, { summary: 1, rollups: 1, active: 10, history: 5, rwa: 10 })
    assert.equal(result.metrics.activeCapital, 750000)
    assert.equal(result.allocation[0].amount, 750000)
    assert.equal(result.maturities[0].dealId, 'earliest-not-on-page')
    assert.equal(result.rollups?.maturityPrincipal, 750000)
    assert.equal(result.rollups?.rwaPrincipalAtomic, '10088063165309911040')
    assert.equal(result.activePage.hasMore, false)
    assert.equal(result.rwaPage.hasMore, false)
    assert.equal(result.history.hasMore, false)
    assert.deepEqual(requests.filter(r => r.table === 'deals').map(r => r.order), [['funded_at', 'id'], ['funded_at', 'id']])
    assert.deepEqual(requests.find(r => r.table === 'rwa_investor_positions')?.order, ['id'])
  })

  test('scopes each table and RPC to the current investor without shared cached results', async () => {
    for (const owner of ['investor-a', 'investor-b']) {
      const { supabase, requests } = fixture()
      const result = await getInvestorPortfolio(supabase, owner, profile, labels)
      assert.ok(result)
      assert.ok(result.active.every(row => row.id.startsWith(owner)))
      assert.ok(result.rwaPositions.every(row => row.wallet === `${owner}-wallet`))
      for (const request of requests) assert.equal(request.filters.investor_id ?? request.filters.investor_profile_id ?? request.filters.p_investor_id, owner)
    }
  })

  test('clamps sizes and rejects fractional, infinite and unsafe page offsets', async () => {
    for (const page of [NaN, Infinity, -1, 0, 1.5, Number.MAX_SAFE_INTEGER]) {
      const { supabase, requests } = fixture()
      const result = await getInvestorPortfolio(supabase, 'a', profile, labels, { page, activePage: page, rwaPage: page, pageSize: 100000 })
      assert.ok(result)
      assert.equal(result.activePage.page, 1)
      assert.ok(requests.filter(r => r.range).every(r => r.range![0] === 0 && r.range![1] === 49))
    }
  })

  test('section failures, including rejected fetches, do not masquerade as successful empty lists', async () => {
    for (const section of ['active', 'history', 'rwa']) for (const rejected of [false, true]) {
      const { supabase } = fixture(section, rejected)
      const result = await getInvestorPortfolio(supabase, 'a', profile, labels)
      assert.ok(result)
      assert.equal(result.activePage.error, section === 'active')
      assert.equal(result.history.error, section === 'history')
      assert.equal(result.rwaPage.error, section === 'rwa')
      assert.equal(result.metrics.activeCapital, 750000)
    }
  })

  test('rollup failure leaves totals unavailable instead of recomputing them from the page', async () => {
    const { supabase } = fixture('get_investor_portfolio_rollups')
    const result = await getInvestorPortfolio(supabase, 'a', profile, labels)
    assert.ok(result)
    assert.equal(result.rollups, null)
    assert.deepEqual(result.allocation, [])
    assert.deepEqual(result.maturities, [])
    assert.equal(result.active.length, 10)
  })

  test('a failed required summary throws, and non-investors issue no reads', async () => {
    const { supabase, requests } = fixture('get_investor_portfolio_summary')
    assert.equal(await getInvestorPortfolio(supabase, 'a', { user_type: 'supplier' }, labels), null)
    assert.equal(requests.length, 0)
    await assert.rejects(getInvestorPortfolio(supabase, 'a', profile, labels), /summary unavailable/)
  })

  test('out-of-range successful pages remain distinguishable from query failures', async () => {
    const { supabase } = fixture()
    const result = await getInvestorPortfolio(supabase, 'a', profile, labels, { activePage: 126, rwaPage: 113 })
    assert.ok(result)
    assert.equal(result.active.length, 0)
    assert.equal(result.activePage.error, false)
    assert.equal(result.activePage.total, 1250)
    assert.equal(result.rwaPage.error, false)
    assert.equal(result.rwaPage.total, 1120)
  })
})
