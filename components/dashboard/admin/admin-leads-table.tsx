'use client'

import { useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toIntlLocale } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import type { LeadRow } from '@/lib/admin/get-leads'
import { cn } from '@/lib/utils'
import { Download } from 'lucide-react'

type AdminLeadsTableProps = {
  leads: LeadRow[]
  eventSlugs: string[]
  selectedEvent: string | null
}

function formatDate(value: string, locale: string) {
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function truncate(value: string | null, max = 80) {
  if (!value) return '—'
  return value.length > max ? `${value.slice(0, max)}…` : value
}

function leadsToCsv(leads: LeadRow[]) {
  const headers = [
    'created_at',
    'event_slug',
    'name',
    'email',
    'company',
    'role',
    'country',
    'phone',
    'current_financing',
    'funding_timeline',
    'supplier_payment_process',
    'biggest_challenge',
    'last_financing_experience',
    'locale',
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'referrer',
  ]

  const escape = (value: string | null | undefined) => {
    const text = value ?? ''
    if (text.includes(',') || text.includes('"') || text.includes('\n')) {
      return `"${text.replace(/"/g, '""')}"`
    }
    return text
  }

  const rows = leads.map((lead) =>
    headers.map((header) => escape(lead[header as keyof LeadRow] as string | null)).join(','),
  )

  return [headers.join(','), ...rows].join('\n')
}

export function AdminLeadsTable({ leads, eventSlugs, selectedEvent }: AdminLeadsTableProps) {
  const { t, locale } = useI18n()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filterValue = selectedEvent ?? 'all'

  const onFilterChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value === 'all') {
      params.delete('event')
    } else {
      params.set('event', value)
    }
    router.push(`/dashboard/admin/leads?${params.toString()}`)
  }

  const exportCsv = () => {
    const csv = leadsToCsv(leads)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `mercato-leads-${selectedEvent ?? 'all'}-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const expandedLead = useMemo(
    () => leads.find((lead) => lead.id === expandedId) ?? null,
    [expandedId, leads],
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">{t('adminLeads.filterEvent')}</span>
          <Select value={filterValue} onValueChange={onFilterChange}>
            <SelectTrigger aria-label={t('adminLeads.filterEvent')} className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('adminLeads.filterAll')}</SelectItem>
              {eventSlugs.map((slug) => (
                <SelectItem key={slug} value={slug}>
                  {slug}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={exportCsv}
          disabled={leads.length === 0}
        >
          <Download className="mr-2 h-4 w-4" aria-hidden />
          {t('adminLeads.exportCsv')}
        </Button>
      </div>

      {leads.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border/70 p-8 text-center text-sm text-muted-foreground">
          {t('adminLeads.empty')}
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl border">
          <Table className="workspace-records">
            <TableHeader>
              <TableRow>
                <TableHead>{t('adminLeads.columns.date')}</TableHead>
                <TableHead>{t('adminLeads.columns.name')}</TableHead>
                <TableHead>{t('adminLeads.columns.company')}</TableHead>
                <TableHead>{t('adminLeads.columns.role')}</TableHead>
                <TableHead>{t('adminLeads.columns.email')}</TableHead>
                <TableHead>{t('adminLeads.columns.event')}</TableHead>
                <TableHead>{t('adminLeads.columns.challenge')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => (
                <TableRow
                  key={lead.id}
                  className={cn('cursor-pointer', expandedId === lead.id && 'bg-muted/40')}
                  onClick={() => setExpandedId(expandedId === lead.id ? null : lead.id)}
                >
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(lead.created_at, locale)}
                  </TableCell>
                  <TableCell data-label={t('adminLeads.columns.name')} className="font-medium">
                    <button
                      type="button"
                      className="text-left text-primary underline-offset-4 hover:underline"
                      aria-expanded={expandedId === lead.id}
                    >
                      {lead.name}
                    </button>
                  </TableCell>
                  <TableCell data-label={t('adminLeads.columns.company')}>
                    {lead.company ?? '—'}
                  </TableCell>
                  <TableCell data-label={t('adminLeads.columns.role')} className="capitalize">
                    {lead.role ?? '—'}
                  </TableCell>
                  <TableCell data-label={t('adminLeads.columns.email')}>{lead.email}</TableCell>
                  <TableCell data-label={t('adminLeads.columns.event')} className="text-xs">
                    {lead.event_slug}
                  </TableCell>
                  <TableCell
                    data-label={t('adminLeads.columns.challenge')}
                    className="text-sm text-muted-foreground"
                  >
                    {truncate(lead.biggest_challenge)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {expandedLead ? (
        <div className="rounded-2xl border bg-card p-6 [overflow-wrap:anywhere]">
          <h3 className="mb-4 font-semibold">{t('adminLeads.detailTitle')}</h3>
          <dl className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ['adminLeads.fields.currentFinancing', expandedLead.current_financing],
                ['adminLeads.fields.fundingTimeline', expandedLead.funding_timeline],
                ['adminLeads.fields.supplierPaymentProcess', expandedLead.supplier_payment_process],
                ['adminLeads.fields.biggestChallenge', expandedLead.biggest_challenge],
                ['adminLeads.fields.lastFinancingExperience', expandedLead.last_financing_experience],
                ['adminLeads.fields.phone', expandedLead.phone],
                ['adminLeads.fields.country', expandedLead.country],
              ] as Array<[string, string | null]>
            ).map(([labelKey, value]) => (
              <div key={labelKey}>
                <dt className="text-xs font-medium text-muted-foreground">{t(labelKey)}</dt>
                <dd className="mt-1 text-sm whitespace-pre-wrap">{value || '—'}</dd>
              </div>
            ))}
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-muted-foreground">
                {t('adminLeads.fields.attribution')}
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                {[expandedLead.utm_source, expandedLead.utm_medium, expandedLead.utm_campaign]
                  .filter(Boolean)
                  .join(' · ') || '—'}
                {expandedLead.referrer ? (
                  <span className="mt-1 block text-xs">Referrer: {expandedLead.referrer}</span>
                ) : null}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}
    </div>
  )
}
