import { buildDashboardViewModel } from '@/lib/dashboard/build-view-model'
import type { DashboardPayload } from '@/lib/dashboard/types'
import type { Messages } from '@/lib/i18n/dictionaries'
import { DashboardDealsPanel } from '@/components/dashboard/dashboard-deals-panel'
import { AdminCommandHero } from './admin-command-hero'
import { AdminOperationsGrid } from './admin-operations-grid'
import { AdminApprovalQueue } from './admin-approval-queue'
import { AdminPipeline } from './admin-pipeline'
import { AdminPriorityStrip } from './admin-priority-strip'

type AdminDashboardProps = {
  data: DashboardPayload
  t: Messages
}

export function AdminDashboard({ data, t }: AdminDashboardProps) {
  const { adminStats, deals } = data
  if (!adminStats) return null

  const vm = buildDashboardViewModel(t, data)

  return (
    <div className="workspace-page space-y-8">
      <AdminCommandHero welcome={vm.welcome} t={t} />

      <div className="grid items-start gap-7 xl:grid-cols-[1fr_1.2fr]">
        <AdminPriorityStrip stats={adminStats} t={t} />
        <AdminPipeline stats={adminStats} t={t} />
      </div>

      {data.adminApprovalPreview.length > 0 && <AdminApprovalQueue items={data.adminApprovalPreview} t={t} />}

      <DashboardDealsPanel
        deals={deals}
        viewAllHref={vm.dealsViewAllHref}
        statusLabels={vm.statusLabels}
        labels={vm.dealsLabels}
        columns={vm.dealsColumns}
      />
      <AdminOperationsGrid t={t} />
    </div>
  )
}
