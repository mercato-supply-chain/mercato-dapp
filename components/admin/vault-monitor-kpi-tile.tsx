import { DashboardStatTile } from '@/components/dashboard/dashboard-stat-tile'
import type { LucideIcon } from 'lucide-react'

export function KpiTile(props: {
  label: string
  value: string
  icon: LucideIcon
  highlight?: boolean
}) {
  return <DashboardStatTile {...props} />
}
