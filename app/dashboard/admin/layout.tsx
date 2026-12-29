import { getAdminQueueData } from '@/lib/admin/get-admin-queue-data'
import { getConfiguredVaultAddress, requireAdminProfile } from '@/lib/admin/require-admin'
import { AdminSubnav } from '@/components/dashboard/admin/admin-subnav'

export default async function AdminSectionLayout({ children }: { children: React.ReactNode }) {
  const { supabase } = await requireAdminProfile()
  const queue = await getAdminQueueData(supabase).catch(() => null)
  const vaultConfigured = Boolean(getConfiguredVaultAddress())

  return (
    <div className="workspace-page">
      <AdminSubnav
        pendingCount={queue ? queue.items.length + queue.createEscrowItems.length : undefined}
        releaseCount={queue?.releaseFallbackItems.length}
        vaultConfigured={vaultConfigured}
      >
        {children}
      </AdminSubnav>
    </div>
  )
}
