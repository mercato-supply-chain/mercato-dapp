import { AdminDashboard } from '@/components/dashboard/admin/admin-dashboard'
import { DashboardHero } from '@/components/dashboard/dashboard-hero'
import { DashboardStatTile } from '@/components/dashboard/dashboard-stat-tile'
import { DashboardActionGrid } from '@/components/dashboard/dashboard-action-grid'
import { DashboardDealsPanel } from '@/components/dashboard/dashboard-deals-panel'
import { DashboardSupplierFilter } from '@/components/dashboard/dashboard-supplier-filter'
import { buildDashboardViewModel, getDashboardStatTiles } from '@/lib/dashboard/build-view-model'
import type { DashboardPayload } from '@/lib/dashboard/types'
import type { Messages } from '@/lib/i18n/dictionaries'
import { cn } from '@/lib/utils'

type DashboardOverviewProps = {
  data: DashboardPayload
  t: Messages
}

export function DashboardOverview({ data, t }: DashboardOverviewProps) {
  const { profile, adminStats, deals, supplierCompanies, companyFilterId } = data
  const userType = profile.userType
  if (userType === 'admin' && adminStats) {
    return <AdminDashboard data={data} t={t} />
  }

  const vm = buildDashboardViewModel(t, data)
  const statTiles = getDashboardStatTiles(t, data)
  const recent = deals.slice(0, 3)
  const filteredCompany = userType === 'supplier' && supplierCompanies.find((c) => c.id === companyFilterId)
  const dealsHref = filteredCompany
    ? `/dashboard/deals?company=${encodeURIComponent(filteredCompany.id)}`
    : '/dashboard/deals'

  return (
    <div className="workspace-page space-y-8 sm:space-y-10">
      <DashboardHero
        welcome={vm.welcome}
        tagline={vm.tagline}
        companyLine={vm.companyLine}
        primaryAction={vm.primaryAction}
      />

      {userType === 'supplier' && (
        <DashboardSupplierFilter
          companies={supplierCompanies}
          activeCompanyId={companyFilterId}
          labels={t.dashboard}
        />
      )}

      {statTiles.length > 0 && (
        <div className={cn('workspace-summary max-sm:gap-x-4',
          statTiles.length === 3 ? 'grid-cols-1 max-sm:gap-y-3 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4',
        )}>
          {statTiles.map((tile) => <DashboardStatTile key={tile.label} {...tile} inline compact={statTiles.length === 3} />)}
        </div>
      )}

      <DashboardDealsPanel
        deals={recent}
        viewAllHref={userType === 'investor' ? '/dashboard/investments' : dealsHref}
        statusLabels={vm.statusLabels}
        labels={vm.dealsLabels}
        columns={vm.dealsColumns}
        preview
      />
      <DashboardActionGrid title={t.dashboard.handyActions} actions={vm.actions} />
    </div>
  )
}
