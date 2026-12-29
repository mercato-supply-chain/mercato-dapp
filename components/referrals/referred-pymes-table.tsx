import type { Locale } from '@/lib/i18n/config'
import { formatMoney } from '@/lib/i18n/format'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { ReferredPymeView } from '@/lib/referrals/get-supplier-referral-dashboard'
import type { ReferredPymeStatus } from '@/lib/referrals/referred-pyme-status'
import { ReferralStatusBadge } from './referral-status-badge'

type Labels = {
  previous: string
  next: string
  title: string
  empty: string
  company: string
  status: string
  deals: string
  requested: string
  funded: string
  source: string
  directReferral: string
  viewProfile: string
  statusLabels: Record<ReferredPymeStatus, string>
}

type Props = {
  locale: Locale
  rows: ReferredPymeView[]
  labels: Labels
  page: number
  total: number
  pageSize: number
  baseQuery: string
}

export function ReferredPymesTable({ locale, rows, labels, page, total, pageSize, baseQuery }: Props) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  return (
    <section className="space-y-4">
      <h2 className="workspace-heading">{labels.title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{labels.empty}</p>
      ) : (
        <Table className="workspace-records">
          <TableHeader>
            <TableRow>
              <TableHead>{labels.company}</TableHead>
              <TableHead>{labels.status}</TableHead>
              <TableHead>{labels.deals}</TableHead>
              <TableHead>{labels.requested}</TableHead>
              <TableHead>{labels.funded}</TableHead>
              <TableHead>{labels.source}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const name =
                row.profile.company_name ??
                row.profile.full_name ??
                row.profile.contact_name ??
                labels.directReferral
              return (
                <TableRow key={`${row.profileId ?? row.referralInvitationId}`}>
                  <TableCell className="font-medium">{name}</TableCell>
                  <TableCell data-label={labels.status}>
                    <ReferralStatusBadge status={row.status} label={labels.statusLabels[row.status]} />
                  </TableCell>
                  <TableCell data-label={labels.deals}>{row.dealCount}</TableCell>
                  <TableCell data-label={labels.requested}>
                    {formatMoney(locale, row.requestedVolume)}
                  </TableCell>
                  <TableCell data-label={labels.funded}>
                    {formatMoney(locale, row.fundedVolume)}
                  </TableCell>
                  <TableCell data-label={labels.source}>
                    {row.attributionSource === 'legacy' ? labels.directReferral : 'Invitation'}
                  </TableCell>
                  <TableCell>
                    {row.profileId ? (
                      <Button variant="link" className="h-auto p-0" asChild>
                        <Link href={`/pymes/${row.profileId}`}>{labels.viewProfile}</Link>
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
      {pageCount > 1 && (
        <div className="flex justify-center gap-2">
          {page > 1 && (
            <Button variant="outline" size="sm" asChild>
              <a href={`/dashboard/referrals?${baseQuery}&pymePage=${page - 1}`}>{labels.previous}</a>
            </Button>
          )}
          {page < pageCount && (
            <Button variant="outline" size="sm" asChild>
              <a href={`/dashboard/referrals?${baseQuery}&pymePage=${page + 1}`}>{labels.next}</a>
            </Button>
          )}
        </div>
      )}
    </section>
  )
}
