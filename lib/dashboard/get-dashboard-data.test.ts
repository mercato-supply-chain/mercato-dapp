import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { SupabaseClient } from '@supabase/supabase-js'
import { DashboardQueryError, getDashboardData } from './get-dashboard-data'

interface SupplierCompanyFixture {
  id: string
  owner_id: string
  company_name: string | null
  logo_url: string | null
}

interface DealFixture {
  id: string
  supplier_id: string
  status: string
  title: string
  product_name: string
  amount: number
  term_days: number
  interest_rate: number
  created_at: string
  funded_at: string | null
}

interface MilestoneFixture {
  id: string
  deal_id: string
  status: 'pending' | 'in_progress' | 'completed'
}

interface RecordedQuery {
  table: string
  columns: string
  options?: { count?: string; head?: boolean }
  filters: Array<{ op: 'eq' | 'in'; column: string; value: unknown }>
  limitValue?: number
}

const POSTGREST_API_ROW_CAP = 1000

function createFixtureSupabase(fixtures: {
  companies: SupplierCompanyFixture[]
  deals: DealFixture[]
  milestones: MilestoneFixture[]
  failOnTable?: string
}) {
  const queries: RecordedQuery[] = []

  function execute(query: RecordedQuery) {
    queries.push(query)

    if (fixtures.failOnTable === query.table) {
      return Promise.resolve({
        data: null,
        count: null,
        error: { code: '57014', message: 'statement timeout' },
      })
    }

    if (query.table === 'supplier_companies') {
      const rows = fixtures.companies.filter((row) =>
        query.filters.every((f) =>
          f.op === 'eq'
            ? row[f.column as keyof SupplierCompanyFixture] === f.value
            : Array.isArray(f.value) && f.value.includes(row[f.column as keyof SupplierCompanyFixture]),
        ),
      )
      return Promise.resolve({ data: rows, count: rows.length, error: null })
    }

    if (query.table === 'deals') {
      const matched = fixtures.deals.filter((row) =>
        query.filters.every((f) =>
          f.op === 'eq'
            ? row[f.column as keyof DealFixture] === f.value
            : Array.isArray(f.value) && f.value.includes(row[f.column as keyof DealFixture]),
        ),
      )
      if (query.options?.head) {
        return Promise.resolve({ data: null, count: matched.length, error: null })
      }
      const cap = query.limitValue ?? POSTGREST_API_ROW_CAP
      return Promise.resolve({ data: matched.slice(0, cap), count: matched.length, error: null })
    }

    if (query.table === 'milestones') {
      const dealsById = new Map(fixtures.deals.map((d) => [d.id, d]))
      const usesInnerDealJoin = query.columns.includes('deals!inner')

      const matched = fixtures.milestones.filter((m) => {
        const deal = dealsById.get(m.deal_id)
        if (usesInnerDealJoin && !deal) return false

        return query.filters.every((f) => {
          if (f.column.startsWith('deals.')) {
            if (!deal) return false
            const dealCol = f.column.slice('deals.'.length) as keyof DealFixture
            const val = deal[dealCol]
            return f.op === 'eq' ? val === f.value : Array.isArray(f.value) && f.value.includes(val)
          }
          const val = m[f.column as keyof MilestoneFixture]
          return f.op === 'eq' ? val === f.value : Array.isArray(f.value) && f.value.includes(val)
        })
      })

      if (query.options?.head) {
        return Promise.resolve({ data: null, count: matched.length, error: null })
      }
      return Promise.resolve({
        data: matched.slice(0, POSTGREST_API_ROW_CAP),
        count: matched.length,
        error: null,
      })
    }

    throw new Error(`Unexpected table: ${query.table}`)
  }

  const client = {
    from(table: string) {
      return {
        select(columns: string, options?: { count?: string; head?: boolean }) {
          const state: RecordedQuery = { table, columns, options, filters: [] }
          const builder = {
            eq(column: string, value: unknown) {
              state.filters.push({ op: 'eq', column, value })
              return builder
            },
            in(column: string, value: unknown[]) {
              state.filters.push({ op: 'in', column, value })
              return builder
            },
            order() {
              return builder
            },
            limit(n: number) {
              state.limitValue = n
              return builder
            },
            then<TResult1 = unknown, TResult2 = never>(
              onfulfilled?: ((value: unknown) => TResult1 | PromiseLike<TResult1>) | null,
              onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
            ) {
              return execute(state).then(onfulfilled, onrejected)
            },
          }
          return builder
        },
      }
    },
  }

  return { client: client as unknown as SupabaseClient, queries }
}

function makeDeal(id: string, supplierId: string, status = 'in_progress'): DealFixture {
  return {
    id,
    supplier_id: supplierId,
    status,
    title: `Deal ${id}`,
    product_name: `Product ${id}`,
    amount: 1000,
    term_days: 30,
    interest_rate: 12,
    created_at: '2026-06-01T00:00:00.000Z',
    funded_at: status === 'seeking_funding' ? null : '2026-06-02T00:00:00.000Z',
  }
}

describe('getDashboardData (supplier branch)', () => {
  it('returns empty deals and null roleStats with 1 request when a supplier has no companies', async () => {
    const { client, queries } = createFixtureSupabase({
      companies: [{ id: 'other-co', owner_id: 'other-supplier', company_name: 'Other', logo_url: null }],
      deals: [makeDeal('d-other', 'other-co')],
      milestones: [{ id: 'm-1', deal_id: 'd-other', status: 'in_progress' }],
    })

    const result = await getDashboardData(client, 'supplier-1', { user_type: 'supplier' }, undefined, null)

    assert.equal(queries.length, 1)
    assert.equal(queries[0].table, 'supplier_companies')
    assert.deepEqual(result.supplierCompanies, [])
    assert.deepEqual(result.deals, [])
    assert.equal(result.roleStats, null)
  })

  it('counts in-progress milestones through deals for all-companies and selected-company views without a deal-ID lookup', async () => {
    const fixtures = {
      companies: [
        { id: 'co-a', owner_id: 'supplier-1', company_name: 'Alpha', logo_url: null },
        { id: 'co-b', owner_id: 'supplier-1', company_name: 'Beta', logo_url: null },
        { id: 'co-foreign', owner_id: 'supplier-2', company_name: 'Foreign', logo_url: null },
      ],
      deals: [
        makeDeal('d-1', 'co-a', 'in_progress'),
        makeDeal('d-2', 'co-b', 'funded'),
        makeDeal('d-3', 'co-b', 'completed'),
        makeDeal('d-foreign', 'co-foreign', 'in_progress'),
      ],
      milestones: [
        { id: 'm-1', deal_id: 'd-1', status: 'in_progress' as const },
        { id: 'm-2', deal_id: 'd-1', status: 'pending' as const },
        { id: 'm-3', deal_id: 'd-2', status: 'in_progress' as const },
        { id: 'm-4', deal_id: 'd-2', status: 'in_progress' as const },
        { id: 'm-5', deal_id: 'd-3', status: 'completed' as const },
        { id: 'm-foreign', deal_id: 'd-foreign', status: 'in_progress' as const },
      ],
    }

    const allScope = createFixtureSupabase(fixtures)
    const allData = await getDashboardData(allScope.client, 'supplier-1', { user_type: 'supplier' }, undefined, null)

    assert.equal(allScope.queries.length, 6)
    assert.equal(
      allScope.queries.some((q) => q.table === 'deals' && q.columns === 'id'),
      false,
      'must not perform a separate deals(id) lookup',
    )
    const milestoneQueryAll = allScope.queries.find((q) => q.table === 'milestones')
    assert.ok(milestoneQueryAll)
    assert.equal(milestoneQueryAll.columns, 'id, deals!inner(id)')
    assert.deepEqual(allData.roleStats, {
      total: 3,
      active: 2,
      completed: 1,
      pendingDeliveries: 3,
    })

    const singleScope = createFixtureSupabase(fixtures)
    const singleData = await getDashboardData(
      singleScope.client,
      'supplier-1',
      { user_type: 'supplier' },
      undefined,
      'co-a',
    )

    assert.equal(singleScope.queries.length, 6)
    assert.deepEqual(singleData.roleStats, {
      total: 1,
      active: 1,
      completed: 0,
      pendingDeliveries: 1,
    })
  })

  it('ignores another supplier company filter ID and stays scoped to the signed-in supplier companies', async () => {
    const { client, queries } = createFixtureSupabase({
      companies: [
        { id: 'co-a', owner_id: 'supplier-1', company_name: 'Alpha', logo_url: null },
        { id: 'co-foreign', owner_id: 'supplier-2', company_name: 'Foreign', logo_url: null },
      ],
      deals: [
        makeDeal('d-own', 'co-a', 'in_progress'),
        makeDeal('d-foreign', 'co-foreign', 'in_progress'),
      ],
      milestones: [
        { id: 'm-own', deal_id: 'd-own', status: 'in_progress' },
        { id: 'm-foreign-1', deal_id: 'd-foreign', status: 'in_progress' },
        { id: 'm-foreign-2', deal_id: 'd-foreign', status: 'in_progress' },
      ],
    })

    const result = await getDashboardData(
      client,
      'supplier-1',
      { user_type: 'supplier' },
      undefined,
      'co-foreign',
    )

    assert.equal(result.roleStats?.pendingDeliveries, 1)
    assert.equal(result.roleStats?.total, 1)
    const milestoneQuery = queries.find((q) => q.table === 'milestones')
    assert.ok(milestoneQuery)
    assert.deepEqual(milestoneQuery.filters, [
      { op: 'eq', column: 'status', value: 'in_progress' },
      { op: 'in', column: 'deals.supplier_id', value: ['co-a'] },
    ])
  })

  it('counts all in-progress milestones when a supplier has over one API page (>1,000) of deals', async () => {
    const totalDeals = 1250
    const deals: DealFixture[] = []
    const milestones: MilestoneFixture[] = []

    for (let i = 0; i < totalDeals; i++) {
      const dealId = `deal-${i}`
      deals.push(makeDeal(dealId, 'co-large', 'in_progress'))
      // Every deal beyond the 1,000-row PostgREST page cap has an in_progress milestone,
      // plus 10 earlier deals, for 260 total in-progress milestones.
      if (i < 10 || i >= POSTGREST_API_ROW_CAP) {
        milestones.push({ id: `ms-${i}`, deal_id: dealId, status: 'in_progress' })
      } else {
        milestones.push({ id: `ms-${i}`, deal_id: dealId, status: 'pending' })
      }
    }

    const { client, queries } = createFixtureSupabase({
      companies: [{ id: 'co-large', owner_id: 'supplier-large', company_name: 'Large Co', logo_url: null }],
      deals,
      milestones,
    })

    const result = await getDashboardData(
      client,
      'supplier-large',
      { user_type: 'supplier' },
      undefined,
      null,
    )

    assert.equal(queries.length, 6)
    assert.equal(result.roleStats?.total, 1250)
    assert.equal(result.roleStats?.pendingDeliveries, 260)
  })

  it('throws DashboardQueryError when the milestone count query fails', async () => {
    const { client } = createFixtureSupabase({
      companies: [{ id: 'co-a', owner_id: 'supplier-1', company_name: 'Alpha', logo_url: null }],
      deals: [makeDeal('d-1', 'co-a', 'in_progress')],
      milestones: [{ id: 'm-1', deal_id: 'd-1', status: 'in_progress' }],
      failOnTable: 'milestones',
    })

    await assert.rejects(
      () => getDashboardData(client, 'supplier-1', { user_type: 'supplier' }, undefined, null),
      (err: unknown) => err instanceof DashboardQueryError && err.operation === 'supplier.pendingDeliveries',
    )
  })
})
