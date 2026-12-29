'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { BadgeCheck, ChevronLeft, ChevronRight, UserRound } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { AdminUserListItem } from '@/lib/admin/types'
import { toIntlLocale } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'

type AdminUsersTableProps = {
  rows: AdminUserListItem[]
  total: number
  page: number
  pageSize: number
}

function displayName(row: AdminUserListItem): string {
  return row.companyName || row.fullName || row.contactName || row.email || '—'
}

function onboardingKey(row: AdminUserListItem): string {
  if (!row.userType) return 'adminUsers.onboarding.incomplete'
  if (row.onboardingCompletedAt) return 'adminUsers.onboarding.completed'
  return 'adminUsers.onboarding.legacy'
}

export function AdminUsersTable({ rows, total, page, pageSize }: AdminUsersTableProps) {
  const { t, locale } = useI18n()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const dateFormat = new Intl.DateTimeFormat(toIntlLocale(locale), {
    dateStyle: 'medium',
  })

  function pageHref(target: number): string {
    const params = new URLSearchParams(searchParams.toString())
    if (target > 1) params.set('page', String(target))
    else params.delete('page')
    const qs = params.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl bg-mist dark:bg-muted px-6 py-12 text-center">
        <UserRound className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" aria-hidden />
        <p className="font-medium">{t('adminUsers.emptyTitle')}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t('adminUsers.emptyHint')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border">
        <Table className="workspace-records user-records" aria-label={t('adminUsers.title')}>
          <TableHeader>
            <TableRow>
              <TableHead>{t('adminUsers.columns.user')}</TableHead>
              <TableHead>{t('adminUsers.columns.role')}</TableHead>
              <TableHead>{t('adminUsers.columns.onboarding')}</TableHead>
              <TableHead>{t('adminUsers.columns.verification')}</TableHead>
              <TableHead>{t('adminUsers.columns.wallet')}</TableHead>
              <TableHead>{t('adminUsers.columns.signup')}</TableHead>
              <TableHead>
                <span className="sr-only">{t('adminUsers.columns.actions')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const name = displayName(row)
              const href = {
                pathname: '/dashboard/admin/users/' + row.id,
                query: Object.fromEntries(searchParams),
              }
              return (
                <TableRow key={row.id}>
                  <TableCell className="xl:w-[26%]">
                    <Link href={href} className="group flex min-w-0 items-center gap-3">
                      <span
                        className="grid size-10 shrink-0 place-items-center rounded-full bg-mist font-semibold text-primary dark:bg-muted"
                        aria-hidden
                      >
                        {name
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((word) => word[0])
                          .join('')
                          .toUpperCase() || '—'}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold group-hover:underline">{name}</p>
                        {name !== row.email && (
                          <p className="mt-0.5 text-xs text-muted-foreground">{row.email}</p>
                        )}
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell data-label={t('adminUsers.columns.role')}>
                    <div>
                      {row.userType ? t(`adminUsers.roles.${row.userType}`) : '—'}
                      {row.country && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          <span className="sr-only">{t('adminUsers.columns.country')} </span>
                          {row.country}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell data-label={t('adminUsers.columns.onboarding')}>
                    <span
                      className={
                        !row.userType ? 'font-medium text-amber-800 dark:text-amber-200' : undefined
                      }
                    >
                      {t(onboardingKey(row))}
                    </span>
                  </TableCell>
                  <TableCell data-label={t('adminUsers.columns.verification')}>
                    {row.verified ? (
                      <Badge className="gap-1 bg-mist font-medium text-primary hover:bg-mist dark:bg-primary/10">
                        <BadgeCheck className="size-3.5" />
                        {t('adminUsers.verification.verified')}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="font-medium text-muted-foreground">
                        {t('adminUsers.verification.unverified')}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell data-label={t('adminUsers.columns.wallet')}>
                    {row.walletProvider ? (
                      <div>
                        {t(
                          row.walletProvider === 'pollar'
                            ? 'adminUsers.wallet.pollar'
                            : 'adminUsers.wallet.swk',
                        )}
                        {row.walletStatus && (
                          <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                            {row.walletStatus}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">{t('adminUsers.wallet.none')}</span>
                    )}
                  </TableCell>
                  <TableCell data-label={t('adminUsers.columns.signup')} className="tabular-nums">
                    <time dateTime={row.createdAt}>{dateFormat.format(new Date(row.createdAt))}</time>
                  </TableCell>
                  <TableCell className="xl:w-12">
                    <Link
                      href={href}
                      className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-primary hover:underline"
                    >
                      <span className="xl:sr-only">{t('adminUsers.viewDetail')}</span>
                      <span className="sr-only">{name}</span>
                      <ChevronRight className="size-4" />
                    </Link>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <nav
        className="flex flex-wrap items-center justify-between gap-3"
        aria-label={t('adminUsers.paginationLabel')}
      >
        <p className="text-xs text-muted-foreground">
          {t('adminUsers.paginationSummary', {
            from: (page - 1) * pageSize + 1,
            to: Math.min(page * pageSize, total),
            total,
          })}
        </p>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link
              href={pageHref(page - 1)}
              tabIndex={page <= 1 ? -1 : undefined}
              aria-disabled={page <= 1}
              className={page <= 1 ? 'pointer-events-none opacity-50' : undefined}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
              {t('adminUsers.previous')}
            </Link>
          </Button>
          <span className="text-xs tabular-nums text-muted-foreground">
            {page} / {totalPages}
          </span>
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link
              href={pageHref(page + 1)}
              tabIndex={page >= totalPages ? -1 : undefined}
              aria-disabled={page >= totalPages}
              className={page >= totalPages ? 'pointer-events-none opacity-50' : undefined}
            >
              {t('adminUsers.next')}
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
        </div>
      </nav>
    </div>
  )
}
