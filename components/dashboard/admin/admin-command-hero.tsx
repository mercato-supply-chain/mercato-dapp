import { FileCheck } from 'lucide-react'
import { DashboardHero } from '@/components/dashboard/dashboard-hero'
import type { Messages } from '@/lib/i18n/dictionaries'

export function AdminCommandHero({ welcome, t }: { welcome: string; t: Messages }) {
  return (
    <DashboardHero
      welcome={welcome}
      tagline={t.adminDashboard.tagline}
      primaryAction={{
        href: '/dashboard/admin/approvals',
        label: t.adminDashboard.primaryCta,
        icon: FileCheck,
      }}
    />
  )
}
