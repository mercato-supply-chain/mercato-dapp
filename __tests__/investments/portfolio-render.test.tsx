import { describe, test } from 'bun:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { InvestmentsDashboard } from '@/components/investments/investments-dashboard'
import { PortfolioPagination, portfolioPageHref } from '@/components/investments/portfolio-pagination'
import { buildInvestorPortfolio } from '@/lib/investments/portfolio-metrics'
import { enDict } from '@/lib/i18n/dictionaries'

function portfolio() {
  return buildInvestorPortfolio({ activeDeals: [], historyDeals: [], historyTotal: 25, page: 3, pageSize: 10,
    summary: { total_deployed: 1250, active_capital: 1250, completed_principal: 0, pending_yield_at_maturity: 0,
      accrued_yield: 0, realized_yield: 0, weighted_apr: 0, deal_count: 1250, active_count: 1250,
      completed_count: 0, open_escrows_by_smb: {} }, displayName: null, smbFallback: 'SMB', dealFallbackTitle: 'Deal',
    rollups: { allocation: [], maturities: [], maturityPrincipal: 1250, maturityYield: 0,
      rwaTotal: 1120, rwaPrincipalAtomic: '1120', rwaUnitsAtomic: '1120', rwaSettledAtomic: '0' },
  })
}

describe('portfolio paging and failure rendering', () => {
  test('each paging link preserves the other two independent page selections', () => {
    const p = portfolio()
    p.activePage = { page: 126, pageSize: 10, total: 1250, hasMore: false, error: false }
    p.rwaPage = { page: 112, pageSize: 10, total: 1120, hasMore: false, error: false }
    const url = new URL(portfolioPageHref(p, 'all', { activePage: 125 }), 'http://localhost')
    assert.equal(url.searchParams.get('page'), '3')
    assert.equal(url.searchParams.get('rwaPage'), '112')
    assert.equal(url.searchParams.get('activePage'), '125')
    const html = renderToStaticMarkup(<PortfolioPagination portfolio={p} tab="all" section="activePage"
      state={p.activePage} labels={enDict.investments.portfolioSections} title="Active holdings" />)
    assert.match(html, /activePage=125/)
    assert.doesNotMatch(html, /activePage=127/)
    assert.match(html, /aria-disabled="true"/)
  })

  test('rollup failures stay visible while valid row pages and KPI totals render', () => {
    const p = portfolio()
    p.rollups = null
    const html = renderToStaticMarkup(<InvestmentsDashboard portfolio={p} tab="all" t={enDict} />)
    assert.match(html, /role="alert"/)
    assert.ok(html.includes(enDict.investments.portfolioSections.unavailable))
    assert.ok(html.includes(enDict.investments.portfolioSections.creditEmpty))
    assert.ok(!html.includes(enDict.investments.portfolioSections.portfolioTotals))
    assert.ok(html.includes(enDict.investments.totalDeployed))
  })

  test('failed active and RWA reads render alerts instead of successful-empty messages', () => {
    const p = portfolio()
    p.activePage.error = true
    p.rwaPage.error = true
    const html = renderToStaticMarkup(<InvestmentsDashboard portfolio={p} tab="active" t={enDict} />)
    assert.equal((html.match(/role="alert"/g) ?? []).length, 2)
    assert.ok(!html.includes(enDict.investments.portfolioSections.creditEmpty))
    assert.ok(!html.includes(enDict.investments.tabEmpty))
  })

  test('RWA-only investors can see their positions even without direct deals', () => {
    const p = portfolio()
    p.metrics.dealCount = 0
    p.metrics.activeCount = 0
    p.rwaPositions = [{ id: 'rwa-visible', creditAssetId: 'asset', principalAtomic: '1120', unitsAtomic: '1120', settledAtomic: '0', state: 'active', wallet: 'wallet' }]
    const html = renderToStaticMarkup(<InvestmentsDashboard portfolio={p} tab="all" t={enDict} />)
    assert.ok(html.includes('rwa-visi'))
    assert.ok(!html.includes(enDict.investments.emptyTitle))
  })
})
