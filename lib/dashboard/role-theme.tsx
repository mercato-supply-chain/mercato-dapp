import type { ReactNode } from 'react'
import { Package, ShieldCheck, TrendingUp, Users } from 'lucide-react'

export type DashboardRoleKey = 'pyme' | 'investor' | 'supplier' | 'admin'

const sharedTheme = {
  badge: 'bg-brand-pale text-evergreen ring-evergreen/15 dark:bg-white/10 dark:text-emerald-200',
  header: 'from-mist to-mist dark:from-muted dark:to-muted',
  accent: 'text-evergreen dark:text-emerald-300',
  accentMuted: 'bg-evergreen text-white hover:bg-pine',
  actionPrimary: 'border-border bg-mist dark:bg-muted',
  statIcon: 'text-evergreen dark:text-emerald-300',
}

export const DASHBOARD_ROLE_THEME = {
  pyme: { ...sharedTheme, icon: <Package size={18} aria-hidden /> },
  investor: { ...sharedTheme, icon: <TrendingUp size={18} aria-hidden /> },
  supplier: { ...sharedTheme, icon: <Users size={18} aria-hidden /> },
  admin: { ...sharedTheme, icon: <ShieldCheck size={18} aria-hidden /> },
} satisfies Record<DashboardRoleKey, typeof sharedTheme & { icon: ReactNode }>

export function getRoleTheme(userType: string) {
  return DASHBOARD_ROLE_THEME[userType as DashboardRoleKey] ?? DASHBOARD_ROLE_THEME.pyme
}
