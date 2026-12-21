import { getConfiguredVaultAddress, requireAdminProfile } from '@/lib/admin/require-admin'
import { AdminSubnav } from '@/components/dashboard/admin/admin-subnav'

export default async function AdminSectionLayout({ children }: { children: React.ReactNode }) {
  await requireAdminProfile()
  const vaultConfigured = Boolean(getConfiguredVaultAddress())

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl px-4 py-8">
      <AdminSubnav
        vaultConfigured={vaultConfigured}
      />
      {children}
    </div>
  )
}
