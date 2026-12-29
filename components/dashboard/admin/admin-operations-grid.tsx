import {
  BarChart3,
  History,
  UserCog,
  Building2,
  Package,
  ShieldCheck,
  Landmark,
  Unlock,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { DashboardActionGrid } from '@/components/dashboard/dashboard-action-grid'
import type { Messages } from '@/lib/i18n/dictionaries'

type AdminOperationsGridProps = {
  t: Messages
}

type Op = { label: string; description: string; href: string; icon: LucideIcon; primary?: boolean }

export function AdminOperationsGrid({ t }: AdminOperationsGridProps) {
  const m = t.adminDashboard

  const operations: Op[] = [
    {
      label: m.opApprovals,
      description: m.opApprovalsDesc,
      href: '/dashboard/admin/approvals',
      icon: ShieldCheck,
      primary: true,
    },
    {
      label: m.opRelease,
      description: m.opReleaseDesc,
      href: '/dashboard/admin/releases',
      icon: Unlock,
    },
    {
      label: t.dashboardNav.adminUsers,
      description: t.adminUsers.subtitle,
      href: '/dashboard/admin/users',
      icon: UserCog,
    },
    {
      label: t.dashboardNav.activity,
      description: t.adminActivity.subtitle,
      href: '/dashboard/admin/activity',
      icon: History,
    },
    {
      label: t.dashboardNav.analytics,
      description: t.adminAnalytics.subtitle,
      href: '/dashboard/admin/analytics',
      icon: BarChart3,
    },
    { label: m.opDeals, description: m.opDealsDesc, href: '/dashboard/deals', icon: Package },
    { label: m.opMarketplace, description: m.opMarketplaceDesc, href: '/deals', icon: Package },
    { label: m.opSuppliers, description: m.opSuppliersDesc, href: '/suppliers', icon: Building2 },
    {
      label: m.opVaultMonitor,
      description: m.opVaultMonitorDesc,
      href: '/dashboard/admin/vault',
      icon: Landmark,
    },
    {
      label: m.opLeads,
      description: m.opLeadsDesc,
      href: '/dashboard/admin/leads',
      icon: Users,
    },
  ]

  return <DashboardActionGrid title={t.dashboard.handyActions} actions={operations} />
}
