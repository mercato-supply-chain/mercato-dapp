'use client'

import { createContext, useContext, useState, useTransition } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ChevronDown, FileCheck, PanelsTopLeft, RefreshCw, Unlock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ADMIN_OPS_GROUPS, isAdminOpsNavActive } from '@/lib/dashboard/admin-ops-nav'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils'

const AdminRefresh = createContext(0)
export const useAdminRefresh = () => useContext(AdminRefresh)

type AdminSubnavProps = {
  pendingCount?: number
  releaseCount?: number
  vaultConfigured?: boolean
  children: React.ReactNode
}

export function AdminSubnav({
  pendingCount,
  releaseCount,
  vaultConfigured,
  children,
}: AdminSubnavProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useI18n()
  const [pending, startTransition] = useTransition()
  const [epoch, setEpoch] = useState(0)
  const queues = [
    {
      href: '/dashboard/admin/approvals',
      icon: FileCheck,
      label: t('dashboardNav.approvals'),
      count: pendingCount,
    },
    {
      href: '/dashboard/admin/releases',
      icon: Unlock,
      label: t('dashboardNav.releaseQueue'),
      count: releaseCount,
    },
  ]

  return (
    <AdminRefresh.Provider value={epoch}>
      <nav
        className="mb-7 flex flex-wrap items-center gap-1 border-b pb-4 sm:gap-3"
        aria-label={t('adminPage.opsNavLabel')}
      >
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-1.5 px-3" aria-label={t('adminPage.opsNavLabel')}>
              <PanelsTopLeft />
              <span className="hidden md:inline">{t('adminPage.opsNavLabel')}</span>
              {!vaultConfigured && (
                <span
                  className="size-2 rounded-full bg-amber-500"
                  role="img"
                  aria-label={t('adminPage.vaultNeedsSetup')}
                />
              )}
              <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="finance-workspace w-64 rounded-2xl p-2">
            {ADMIN_OPS_GROUPS.map((group) => (
              <div key={group.id}>
                <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                  {t(group.titleKey)}
                </DropdownMenuLabel>
                {group.items.map((item) => {
                  const active = isAdminOpsNavActive(pathname, item.href, item.exact)
                  return (
                    <DropdownMenuItem asChild key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'cursor-pointer gap-2 rounded-xl p-2',
                          active && 'bg-mist text-primary dark:bg-muted',
                        )}
                      >
                        <item.icon className="size-4" />
                        {t(item.labelKey)}
                        {item.href.endsWith('/vault') && !vaultConfigured && (
                          <span className="size-2 rounded-full bg-amber-500" />
                        )}
                      </Link>
                    </DropdownMenuItem>
                  )
                })}
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {queues.map(({ href, icon: Icon, label, count }) => (
          <Link
            key={href}
            href={href}
            aria-label={label + (count == null ? '' : ' ' + count)}
            aria-current={pathname === href ? 'page' : undefined}
            className={cn(
              'flex min-h-10 items-center gap-2 rounded-full px-2.5 text-sm font-medium hover:bg-muted sm:px-4',
              pathname === href && 'bg-mist text-primary dark:bg-muted',
            )}
          >
            <Icon className="size-4" />
            <span className="hidden sm:inline">{label}</span>
            {count != null && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-primary">
                {count}
              </span>
            )}
          </Link>
        ))}
        <Button
          variant="ghost"
          className="ml-auto px-2.5"
          disabled={pending}
          aria-label={t('treasury.refresh')}
          onClick={() =>
            startTransition(() => {
              setEpoch((n) => n + 1)
              router.refresh()
            })
          }
        >
          <RefreshCw className={pending ? 'animate-spin' : ''} />
          <span className="hidden lg:inline">{t('treasury.refresh')}</span>
        </Button>
      </nav>
      {children}
    </AdminRefresh.Provider>
  )
}
