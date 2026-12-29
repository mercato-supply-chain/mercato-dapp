import { getConfiguredVaultAddress, requireAdminProfile } from '@/lib/admin/require-admin'
import { getAdminQueueCount } from '@/lib/admin/get-admin-queue-data'
import { AdminSubnav } from '@/components/dashboard/admin/admin-subnav'

export default async function AdminSectionLayout({ children }: { children: React.ReactNode }) {
  const { supabase } = await requireAdminProfile()
  const [pendingCount, releaseCount] = await Promise.all([
    getAdminQueueCount(supabase, 'approvals'),
    getAdminQueueCount(supabase, 'releases'),
  ])
  const vaultConfigured = Boolean(getConfiguredVaultAddress())

  return (
    <div className="workspace-page">
      <AdminSubnav
        pendingCount={pendingCount}
        releaseCount={releaseCount}
        vaultConfigured={vaultConfigured}
      >
        {children}
      </AdminSubnav>
    </div>
  )
}
