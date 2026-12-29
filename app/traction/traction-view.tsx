'use client'

import { useMemo, useState } from 'react'
import { ArrowDown, Search } from 'lucide-react'
import { Navigation } from '@/components/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useI18n } from '@/lib/i18n/provider'
import type { TractionLead, TractionSummary, TractionUser } from '@/lib/traction/get-traction-data'
import { getCountryLabel } from '@/lib/constants'

type TractionViewProps = {
  users: TractionUser[]
  leads: TractionLead[]
  eventSlugs: string[]
  summary: TractionSummary
}

function formatLocation(country: string | null | undefined) {
  if (!country) return '—'
  return getCountryLabel(country) || country
}

function roleLabel(role: string | null, t: (key: string) => string) {
  if (!role) return '—'
  if (role === 'other') return t('tractionPage.leadsRoleOther')
  if (role === 'pyme' || role === 'investor' || role === 'supplier') {
    return t(`dashboard.roles.${role}`)
  }
  return role
}

export function TractionView({ users, leads, eventSlugs, summary }: TractionViewProps) {
  const { t } = useI18n()
  const [userSearch, setUserSearch] = useState('')
  const [leadSearch, setLeadSearch] = useState('')
  const [leadEventFilter, setLeadEventFilter] = useState('all')

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase()
    return users.filter((user) => {
      if (!query) return true
      const location = formatLocation(user.country).toLowerCase()
      return (
        user.email.toLowerCase().includes(query) ||
        user.display_name.toLowerCase().includes(query) ||
        (user.company_name?.toLowerCase().includes(query) ?? false) ||
        location.includes(query)
      )
    })
  }, [users, userSearch])

  const filteredLeads = useMemo(() => {
    const query = leadSearch.trim().toLowerCase()
    return leads.filter((lead) => {
      if (leadEventFilter !== 'all' && lead.event_slug !== leadEventFilter) return false
      if (!query) return true
      const location = formatLocation(lead.address).toLowerCase()
      return (
        lead.name.toLowerCase().includes(query) ||
        (lead.company?.toLowerCase().includes(query) ?? false) ||
        lead.event_slug.toLowerCase().includes(query) ||
        location.includes(query) ||
        (lead.address?.toLowerCase().includes(query) ?? false)
      )
    })
  }, [leads, leadSearch, leadEventFilter])

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main" tabIndex={-1} className="finance-workspace workspace-page space-y-8">
        <header>
          <h1 className="market-heading">{t('tractionPage.title')}</h1>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
            {t('tractionPage.subtitle')}
          </p>
        </header>
        <nav aria-label={t('tractionPage.title')} className="workspace-summary sm:grid-cols-2">
          {[
            { id: 'users', label: t('tractionPage.usersTitle'), value: summary.totalUsers },
            { id: 'leads', label: t('tractionPage.leadsTitle'), value: summary.totalLeads },
          ].map(({ id, label, value }) => (
            <a
              href={'#' + id}
              key={id}
              className="group flex items-center justify-between gap-2 sm:block"
            >
              <span className="flex items-center gap-2 text-sm text-muted-foreground group-hover:text-primary">
                {label}
                <ArrowDown className="size-4" />
              </span>
              <span className="mt-1 block text-3xl font-semibold tabular-nums tracking-tight text-pine dark:text-foreground">
                {value}
              </span>
            </a>
          ))}
        </nav>

        <Card id="users" className="scroll-mt-24">
          <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="workspace-heading">{t('tractionPage.usersTitle')}</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">{t('tractionPage.usersSubtitle')}</p>
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden />
              <Input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                type="search"
                aria-label={t('tractionPage.searchPlaceholder')}
                placeholder={t('tractionPage.searchPlaceholder')}
                className="h-11 w-full pl-9 lg:w-64"
              />
            </div>
          </CardHeader>
          <CardContent>
            {filteredUsers.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{t('tractionPage.empty')}</p>
            ) : (
              <div className="overflow-x-auto">
                <Table className="workspace-records">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('tractionPage.columns.email')}</TableHead>
                      <TableHead>{t('tractionPage.columns.name')}</TableHead>
                      <TableHead>{t('tractionPage.columns.location')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-semibold">{user.email}</TableCell>
                        <TableCell data-label={t('tractionPage.columns.name')}>
                          {user.display_name || '—'}
                        </TableCell>
                        <TableCell data-label={t('tractionPage.columns.location')}>
                          {formatLocation(user.country)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            <p role="status" className="mt-4 text-xs text-muted-foreground">
              {t('tractionPage.showing', { shown: filteredUsers.length, total: users.length })}
            </p>
          </CardContent>
        </Card>

        <Card id="leads" className="scroll-mt-24">
          <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="workspace-heading">{t('tractionPage.leadsTitle')}</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">{t('tractionPage.leadsSubtitle')}</p>
              <p className="mt-2 text-sm">
                <a
                  href="https://drive.google.com/drive/folders/1omPjpRVGFazpQzKgSIe0smAOeV8MW3rg?usp=sharing"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {t('tractionPage.leadsLoiLink')}
                </a>
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative">
                <Search
                  className="absolute left-2.5 top-3.5 h-4 w-4 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  type="search"
                  aria-label={t('tractionPage.leadsSearchPlaceholder')}
                  placeholder={t('tractionPage.leadsSearchPlaceholder')}
                  className="h-11 w-full pl-9 lg:w-64"
                />
              </div>
              <Select value={leadEventFilter} onValueChange={setLeadEventFilter}>
                <SelectTrigger
                  aria-label={t('tractionPage.leadsFilterEvent')}
                  className="w-full sm:w-44"
                >
                  <SelectValue placeholder={t('tractionPage.leadsFilterEvent')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('tractionPage.leadsFilterAll')}</SelectItem>
                  {eventSlugs.map((slug) => (
                    <SelectItem key={slug} value={slug}>
                      {slug}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {filteredLeads.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {t('tractionPage.leadsEmpty')}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table className="workspace-records">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('tractionPage.leadsColumns.company')}</TableHead>
                      <TableHead>{t('tractionPage.leadsColumns.role')}</TableHead>
                      <TableHead>{t('tractionPage.leadsColumns.event')}</TableHead>
                      <TableHead>{t('tractionPage.leadsColumns.address')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLeads.map((lead) => (
                      <TableRow key={lead.id}>
                        <TableCell>{lead.company ?? '—'}</TableCell>
                        <TableCell data-label={t('tractionPage.leadsColumns.role')}>
                          {roleLabel(lead.role, t)}
                        </TableCell>
                        <TableCell data-label={t('tractionPage.leadsColumns.event')} className="text-sm">
                          {lead.event_slug}
                        </TableCell>
                        <TableCell data-label={t('tractionPage.leadsColumns.address')}>
                          {lead.address?.trim() || '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            <p role="status" className="mt-4 text-xs text-muted-foreground">
              {t('tractionPage.leadsShowing', { shown: filteredLeads.length, total: leads.length })}
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
