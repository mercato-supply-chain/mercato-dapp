import { describe, expect, test as it, mock } from 'bun:test'
import { createClient } from '@supabase/supabase-js'
import { writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { AdminQueuePagination } from '@/components/dashboard/admin/admin-queue-pagination'
import { AdminQueueFilters } from '@/components/dashboard/admin/admin-queue-filters'
import { AdminQueueError } from '@/components/dashboard/admin/admin-queue-error'
import { I18nProvider } from '@/lib/i18n/provider'
import { useRepaymentCommandRefresh } from '@/hooks/use-repayment-command-refresh'

const refreshCalls: string[] = []
mock.module('next/navigation', () => ({ useRouter: () => ({ refresh: () => { refreshCalls.push('router.refresh') } }) }))
import { normalizeQueuePage, queuePageHref } from './queue-pagination'

mock.module('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }))
import { getAdminQueueCount, getAdminQueueData } from './get-admin-queue-data'

type Row = ReturnType<typeof deal>
function deal(index: number, release = false) {
  return {
    id: String(index).padStart(6, '0'), title: `Fixture deal ${index}`, product_name: 'Inventory',
    amount: 1000, interest_rate: 12, term_days: 30, status: 'funded',
    repayment_status: release ? 'ready_to_release' : 'order_confirmed',
    escrow_contract_address: release ? `contract-${index}` : null,
    repayment_total_amount: 1000,
    repayment_milestones: release ? [0, 1, 2].map(index => ({ index, amount: 300, released: false, description: `Repayment ${index + 1}` })) : [],
    created_at: '2026-12-01T00:00:00Z', pyme_id: `pyme-${index % 3}`, supplier_id: `supplier-${index % 2}`,
    investor_id: 'investor', pyme: { company_name: `Buyer ${index % 3}` },
    supplier: { company_name: `Supplier ${index % 2}` }, investor: { full_name: 'Investor' },
  }
}

function fixture(initial: Row[], fail = false) {
  const requests: URL[] = []
  const payloads: Row[][] = []
  const state = { rows: initial }
  const supabase = createClient('https://fixture.supabase.co', 'fixture-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input, init) => {
      const url = new URL(String(input)); requests.push(url)
      if (fail) return new Response(JSON.stringify({ message: 'request failed', code: '57014' }), { status: 500 })
      const p = url.searchParams
      const approvals = p.has('or')
      if (approvals) expect(p.get('or')).toBe('(and(status.in.(funded,in_progress),repayment_status.in.(none,order_confirmed),escrow_contract_address.is.null,investor_id.not.is.null),and(repayment_status.in.(ready_to_release,funded,partially_released,funding,escrow_initialized),escrow_contract_address.not.is.null))')
      else {
        expect(p.get('repayment_status')).toBe('in.(ready_to_release,funded)')
        expect(p.get('escrow_contract_address')).toBe('not.is.null')
      }
      const rows = state.rows.filter(row => {
        const create = ['funded', 'in_progress'].includes(row.status) && ['none', 'order_confirmed'].includes(row.repayment_status) && row.escrow_contract_address === null && row.investor_id !== null
        const release = row.escrow_contract_address !== null && (approvals ? ['ready_to_release', 'funded', 'partially_released', 'funding', 'escrow_initialized'] : ['ready_to_release', 'funded']).includes(row.repayment_status)
        return (approvals ? create || release : release) && ['pyme_id', 'supplier_id'].every(key => !p.has(key) || p.get(key) === `eq.${row[key as 'pyme_id' | 'supplier_id']}`)
      })
      if (init?.method === 'HEAD') return new Response(null, { headers: { 'content-range': '*/' + rows.length } })
      const ascending = p.get('order')?.startsWith('created_at.asc')
      expect(p.get('order')).toBe(ascending ? 'created_at.asc.nullsfirst,id.asc' : 'created_at.desc.nullslast,id.desc')
      rows.sort((a, b) => (a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)) * (ascending ? 1 : -1))
      const offset = Number(p.get('offset') ?? 0)
      if (offset > 0 && offset >= rows.length) return new Response(JSON.stringify({ code: 'PGRST103', message: 'Requested range not satisfiable' }), { status: 416 })
      const limit = Number(p.get('limit') ?? 1000)
      expect(limit).toBe(25)
      const data = rows.slice(offset, offset + Math.min(limit, 1000)); payloads.push(data)
      return new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json', 'content-range': `${offset}-${offset + data.length - 1}/${rows.length}` } })
    } },
  })
  return { supabase, requests, payloads, state }
}

describe('bounded admin queues', () => {
  it('counts eligible deals for badges without loading the full queues', async () => {
    const f = fixture([deal(1), deal(2, true)])
    expect(await getAdminQueueCount(f.supabase, 'approvals')).toBe(2)
    expect(await getAdminQueueCount(f.supabase, 'releases')).toBe(1)
    expect(f.payloads).toHaveLength(0)
  })

  it('loads only release-eligible deals and keeps every milestone on the deal page', async () => {
    const f = fixture([deal(1), ...Array.from({ length: 30 }, (_, i) => deal(i + 2, true))])
    const result = await getAdminQueueData(f.supabase, { queue: 'releases', sort: 'oldest' })
    expect(f.requests).toHaveLength(1)
    expect(result.total).toBe(30)
    expect(result.createEscrowItems).toHaveLength(0)
    expect(result.releaseFallbackItems).toHaveLength(75)
    expect(result.releaseFallbackItems.filter(row => row.dealId === '000026').map(row => row.milestoneIndex)).toEqual([0, 1, 2])
  })

  it('preserves creation, ongoing management, fallback, and add-next eligibility', async () => {
    const ongoing = deal(2, true); ongoing.repayment_status = 'funding'
    const next = deal(3, true); next.repayment_status = 'partially_released'; next.repayment_milestones.forEach(m => { m.released = true })
    const fallback = deal(4, true); fallback.repayment_milestones = []
    const excluded = deal(5); excluded.status = 'cancelled'
    const f = fixture([deal(1), ongoing, next, fallback, excluded])
    const result = await getAdminQueueData(f.supabase, { queue: 'approvals', sort: 'oldest' })
    expect(f.requests).toHaveLength(1)
    expect(result.total).toBe(4)
    expect(result.createEscrowItems.map(row => row.dealId)).toEqual(['000001'])
    expect(result.items.filter(row => row.dealId === next.id)[0].milestoneTitle).toBe('Add next repayment milestone')
    expect(result.items.filter(row => row.dealId === ongoing.id)).toHaveLength(3)
    expect(result.releaseFallbackItems).toHaveLength(1)
    expect(result.releaseFallbackItems[0].dealId).toBe(fallback.id)
  })

  it('uses stable ties in both directions and reaches rows beyond the API cap', async () => {
    const rows = Array.from({ length: 1201 }, (_, i) => deal(i, true)).reverse()
    for (const sort of ['oldest', 'newest'] as const) {
      const f = fixture(rows)
      const first = await getAdminQueueData(f.supabase, { queue: 'releases', sort })
      const second = await getAdminQueueData(f.supabase, { queue: 'releases', sort, page: 2 })
      const last = await getAdminQueueData(f.supabase, { queue: 'releases', sort, page: 49 })
      expect(first.releaseFallbackItems[0].dealId).toBe(sort === 'oldest' ? '000000' : '001200')
      expect(second.releaseFallbackItems[0].dealId).toBe(sort === 'oldest' ? '000025' : '001175')
      expect(last.releaseFallbackItems[0].dealId).toBe(sort === 'oldest' ? '001200' : '000000')
    }
  })

  it('filters companies server-side before pagination', async () => {
    for (const company of ['pyme:pyme-1', 'supplier:supplier-1']) {
      const f = fixture(Array.from({ length: 100 }, (_, i) => deal(i, true)))
      const result = await getAdminQueueData(f.supabase, { queue: 'releases', company, page: 2 })
      expect(f.requests[0].searchParams.get(company.startsWith('pyme:') ? 'pyme_id' : 'supplier_id')).toBe('eq.' + company.split(':')[1])
      expect(result.page).toBe(2)
      expect(result.total).toBe(company.startsWith('pyme:') ? 33 : 50)
    }
  })

  it('refreshes the active page and clamps it when the last deal leaves', async () => {
    const f = fixture(Array.from({ length: 26 }, (_, i) => deal(i, true)))
    const filters = { queue: 'releases' as const, page: 2, sort: 'oldest' as const }
    expect((await getAdminQueueData(f.supabase, filters)).page).toBe(2)
    f.state.rows[0].title = 'Updated after command'
    expect((await getAdminQueueData(f.supabase, filters)).page).toBe(2)
    f.state.rows.pop()
    const result = await getAdminQueueData(f.supabase, filters)
    expect(result.page).toBe(1)
    expect(result.total).toBe(25)
    expect(result.releaseFallbackItems[0].dealTitle).toBe('Updated after command')
    expect(f.requests.map(url => url.searchParams.get('offset'))).toEqual(['25', '25', '25', null, '0'])
  })

  it('distinguishes request failures from genuinely empty queues', async () => {
    const empty = await getAdminQueueData(fixture([]).supabase, { queue: 'approvals' })
    expect(empty.emptyState).toBe(true)
    expect(empty.total).toBe(0)
    await expect(getAdminQueueData(fixture([], true).supabase, { queue: 'releases' })).rejects.toThrow('Unable to load admin queue')
  })

  it('bounds invalid URL state and preserves company/sort when navigating', () => {
    for (const value of ['bad', '0', '-3', '1.5', 'Infinity', '1000001']) expect(normalizeQueuePage(value)).toBe(1)
    expect(normalizeQueuePage('42')).toBe(42)
    const url = new URL(queuePageHref('/dashboard/admin/releases', 'pyme:buyer', 'oldest', 3), 'https://fixture.test')
    expect(Object.fromEntries(url.searchParams)).toEqual({ company: 'pyme:buyer', sort: 'oldest', page: '3' })
  })

  it('refreshes server data only after local command reconciliation', async () => {
    refreshCalls.length = 0
    let complete: () => Promise<void> = async () => { throw new Error('Hook did not render') }
    function Harness() {
      complete = useRepaymentCommandRefresh(async () => { refreshCalls.push('local refresh') }).refreshAfterCommand
      return null
    }
    renderToStaticMarkup(createElement(Harness))
    await complete()
    expect(refreshCalls).toEqual(['local refresh', 'router.refresh'])
  })

  it('renders navigable URL state, reset filters, and a distinct retry alert', async () => {
    const f = fixture(Array.from({ length: 180 }, (_, i) => deal(i, true)))
    const queue = await getAdminQueueData(f.supabase, { queue: 'releases', company: 'pyme:pyme-1', sort: 'oldest', page: 2 })
    const basePath = '/dashboard/admin/releases'
    const pagination = renderToStaticMarkup(await AdminQueuePagination({ queue, basePath }))
    const filters = renderToStaticMarkup(await AdminQueueFilters({ ...queue, basePath }))
    const error = renderToStaticMarkup(createElement(I18nProvider, { locale: 'en', children: createElement(AdminQueueError, { reset: () => {} }) }))
    expect(pagination.includes('Page 2 of 3')).toBe(true)
    expect(pagination.includes('page=3&amp;company=pyme%3Apyme-1')).toBe(true)
    expect(filters.includes('href="/dashboard/admin/releases?sort=oldest"')).toBe(true)
    expect(error.includes('role="alert"')).toBe(true)
    expect(error.includes('Try again')).toBe(true)
    if (process.env.QUEUE_UI_EVIDENCE_PATH) writeFileSync(process.env.QUEUE_UI_EVIDENCE_PATH, JSON.stringify({ pagination, filters, error }))
  })

  it('compares old dual reads with bounded reads on a 6000-deal fixture', async () => {
    const create = Array.from({ length: 3000 }, (_, i) => deal(i))
    const release = Array.from({ length: 3000 }, (_, i) => deal(i + 3000, true))
    const f = fixture([...create, ...release])
    await getAdminQueueData(f.supabase, { queue: 'releases' })
    const oldBytes = Buffer.byteLength(JSON.stringify(create.slice(0, 1000))) + Buffer.byteLength(JSON.stringify(release.slice(0, 1000)))
    const newBytes = Buffer.byteLength(JSON.stringify(f.payloads[0]))
    const evidence = { fixtureDeals: 6000, apiRowCap: 1000, oldQueries: 2, newQueries: f.requests.length, oldReturnedDeals: 2000, newReturnedDeals: f.payloads[0].length, oldPayloadBytes: oldBytes, newPayloadBytes: newBytes, reductionPercent: Math.round((1 - newBytes / oldBytes) * 10000) / 100 }
    expect(newBytes).toBeLessThan(oldBytes / 30)
    expect(f.payloads[0]).toHaveLength(25)
    console.log('Queue benchmark:', JSON.stringify(evidence))
    if (process.env.QUEUE_EVIDENCE_PATH) writeFileSync(process.env.QUEUE_EVIDENCE_PATH, JSON.stringify(evidence, null, 2) + '\n')
  })
})
