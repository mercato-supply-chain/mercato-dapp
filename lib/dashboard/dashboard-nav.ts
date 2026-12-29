import type { LucideIcon } from 'lucide-react'
import {
  ArrowLeftRight,
  BarChart3,
  Building2,
  CheckCircle2,
  FileCheck,
  History,
  Landmark,
  LayoutDashboard,
  LineChart,
  Package,
  Plus,
  Sprout,
  TrendingUp,
  Unlock,
  UserPlus,
  Users,
  Wallet,
  UserCog,
} from 'lucide-react'
import type { DashboardRoleKey } from './role-theme'

export type DashboardNavItem = {
  href: string
  labelKey: string
  icon: LucideIcon
  /** Match child routes (default true). Set false for overview home. */
  matchPrefix?: boolean
}

export type DashboardNavSection = {
  titleKey: string
  items: DashboardNavItem[]
}

const overview: DashboardNavItem = {
  href: '/dashboard',
  labelKey: 'dashboardNav.overview',
  icon: LayoutDashboard,
  matchPrefix: false,
}

const wallets: DashboardNavItem = {
  href: '/dashboard/wallets',
  labelKey: 'dashboardNav.wallets',
  icon: Wallet,
}

const ramp: DashboardNavItem = {
  href: '/dashboard/ramp',
  labelKey: 'dashboardNav.ramp',
  icon: ArrowLeftRight,
}

const vault: DashboardNavItem = {
  href: '/dashboard/vault',
  labelKey: 'dashboardNav.vault',
  icon: Sprout,
}

const deals: DashboardNavItem = {
  href: '/dashboard/deals',
  labelKey: 'dashboardNav.deals',
  icon: Package,
}

const investments: DashboardNavItem = {
  href: '/dashboard/investments',
  labelKey: 'dashboardNav.investments',
  icon: LineChart,
}

const marketplace: DashboardNavItem = {
  href: '/deals',
  labelKey: 'dashboardNav.marketplace',
  icon: TrendingUp,
}

export function getDashboardNavSections(userType: string): DashboardNavSection[] {
  const role = userType as DashboardRoleKey

  switch (role) {
    case 'investor':
      return [
        {
          titleKey: 'dashboardNav.sectionHome',
          items: [overview],
        },
        {
          titleKey: 'dashboardNav.sectionTreasury',
          items: [wallets, vault, ramp],
        },
        {
          titleKey: 'dashboardNav.sectionPortfolio',
          items: [investments, deals, marketplace],
        },
      ]
    case 'pyme':
      return [
        {
          titleKey: 'dashboardNav.sectionHome',
          items: [overview],
        },
        {
          titleKey: 'dashboardNav.sectionTreasury',
          items: [wallets, vault, ramp],
        },
        {
          titleKey: 'dashboardNav.sectionDeals',
          items: [
            deals,
            { href: '/create-deal', labelKey: 'dashboardNav.createDeal', icon: Plus },
            { href: '/deals?filter=funded', labelKey: 'dashboardNav.browseInvestors', icon: TrendingUp },
          ],
        },
      ]
    case 'supplier':
      return [
        {
          titleKey: 'dashboardNav.sectionHome',
          items: [overview],
        },
        {
          titleKey: 'dashboardNav.sectionTreasury',
          items: [wallets, ramp],
        },
        {
          titleKey: 'dashboardNav.sectionOperations',
          items: [
            deals,
            {
              href: '/dashboard/deliveries',
              labelKey: 'dashboardNav.deliveries',
              icon: CheckCircle2,
            },
            {
              href: '/dashboard/supplier-activity',
              labelKey: 'dashboardNav.supplierActivity',
              icon: LineChart,
            },
            {
              href: '/dashboard/supplier-profile',
              labelKey: 'dashboardNav.companies',
              icon: Building2,
            },
            {
              href: '/dashboard/referrals',
              labelKey: 'dashboardNav.referrals',
              icon: UserPlus,
            },
          ],
        },
      ]
    case 'admin':
      return [
        {
          titleKey: 'dashboardNav.sectionHome',
          items: [overview],
        },
        {
          titleKey: 'dashboardNav.sectionWork',
          items: [
            {
              href: '/dashboard/admin',
              labelKey: 'dashboardNav.adminOverview',
              icon: LayoutDashboard,
              matchPrefix: false,
            },
            {
              href: '/dashboard/admin/approvals',
              labelKey: 'dashboardNav.approvals',
              icon: FileCheck,
            },
            {
              href: '/dashboard/admin/releases',
              labelKey: 'dashboardNav.releaseQueue',
              icon: Unlock,
            },
          ],
        },
        {
          titleKey: 'dashboardNav.sectionPeople',
          items: [
            {
              href: '/dashboard/admin/users',
              labelKey: 'dashboardNav.adminUsers',
              icon: UserCog,
            },
            {
              href: '/dashboard/admin/leads',
              labelKey: 'dashboardNav.leads',
              icon: Users,
            },
            {
              href: '/suppliers',
              labelKey: 'dashboardNav.suppliers',
              icon: Building2,
            },
          ],
        },
        {
          titleKey: 'dashboardNav.sectionInsight',
          items: [
            {
              href: '/dashboard/admin/vault',
              labelKey: 'dashboardNav.vaultMonitor',
              icon: Landmark,
            },
            {
              href: '/dashboard/admin/analytics',
              labelKey: 'dashboardNav.analytics',
              icon: BarChart3,
            },
            {
              href: '/dashboard/admin/activity',
              labelKey: 'dashboardNav.activity',
              icon: History,
            },
          ],
        },
        {
          titleKey: 'dashboardNav.sectionPlatform',
          items: [wallets, ramp, deals, marketplace],
        },
      ]
    default:
      return [
        {
          titleKey: 'dashboardNav.sectionHome',
          items: [overview, wallets],
        },
      ]
  }
}

export function isNavItemActive(pathname: string, item: DashboardNavItem): boolean {
  if (item.matchPrefix === false) {
    return pathname === item.href
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}
