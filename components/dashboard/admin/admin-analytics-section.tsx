import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { type AnalyticsChartRow } from '@/components/dashboard/admin/admin-analytics-chart'
import { LazyAdminAnalyticsChart } from '@/components/dashboard/admin/admin-analytics-chart.dynamic'
import { pctChange } from '@/lib/admin/analytics-definitions'
import type { MetricPair } from '@/lib/admin/get-admin-analytics'
import type { Locale } from '@/lib/i18n/config'
import { formatMoney, toIntlLocale } from '@/lib/i18n/format'
import type { Messages } from '@/lib/i18n/dictionaries'
import { tr } from '@/lib/i18n/server'
import { cn } from '@/lib/utils'

export type MetricFormat = 'count' | 'money' | 'percent' | 'duration'

export type MetricDisplay = {
  labelKey: string
  pair: MetricPair
  format: MetricFormat
}

export type SnapshotDisplay = {
  labelKey: string
  value: number
  format?: MetricFormat
}

function formatValue(value: number | null, format: MetricFormat, locale: Locale, m: Messages): string {
  if (value == null) return '—'
  switch (format) {
    case 'money':
      return formatMoney(locale, value)
    case 'percent':
      return `${value.toLocaleString(toIntlLocale(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
    case 'duration': {
      const hours = value / 3600
      if (hours < 1) return tr(m, 'adminAnalytics.durationMinutes', { count: Math.round(value / 60) })
      if (hours < 48) return tr(m, 'adminAnalytics.durationHours', { count: Math.round(hours) })
      return tr(m, 'adminAnalytics.durationDays', { count: Math.round(hours / 24) })
    }
    default:
      return new Intl.NumberFormat(toIntlLocale(locale)).format(value)
  }
}

function DeltaBadge({ pair, m, locale }: { pair: MetricPair; m: Messages; locale: Locale }) {
  const delta = pctChange(pair.current, pair.previous)
  if (delta == null) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
        <Minus className="h-3 w-3" aria-hidden />
        {tr(m, 'adminAnalytics.noComparison')}
      </span>
    )
  }
  const up = delta > 0
  const flat = delta === 0
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-xs font-medium tabular-nums',
        flat ? 'text-muted-foreground' : up ? 'text-primary' : 'text-foreground',
      )}
    >
      {flat ? (
        <Minus className="h-3 w-3" aria-hidden />
      ) : up ? (
        <ArrowUpRight className="h-3 w-3" aria-hidden />
      ) : (
        <ArrowDownRight className="h-3 w-3" aria-hidden />
      )}
      {`${up ? '+' : ''}${delta.toLocaleString(toIntlLocale(locale), { maximumFractionDigits: 1 })}%`}
    </span>
  )
}

type AdminAnalyticsSectionProps = {
  id: string
  titleKey: string
  descriptionKey: string
  metrics: MetricDisplay[]
  snapshot: SnapshotDisplay[]
  snapshotTitleKey: string
  chartRows: AnalyticsChartRow[]
  chartAriaLabelKey: string
  messages: Messages
  locale: Locale
}

/**
 * One analytics group: period metrics with deltas, a comparison chart, and an
 * accessible table carrying the same numbers.
 */
export function AdminAnalyticsSection({
  id,
  titleKey,
  descriptionKey,
  metrics,
  snapshot,
  snapshotTitleKey,
  chartRows,
  chartAriaLabelKey,
  messages: m,
  locale,
}: AdminAnalyticsSectionProps) {
  return (
    <section className="scroll-mt-24 border-t pt-7" id={id}>
      <h2 className="workspace-heading">{tr(m, titleKey)}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{tr(m, descriptionKey)}</p>
      <div className="my-6 grid items-center gap-5 xl:grid-cols-[.9fr_1.1fr] xl:gap-9">
        <div className="min-w-0 rounded-2xl border bg-card p-3 sm:p-5">
          <LazyAdminAnalyticsChart rows={chartRows} ariaLabelKey={chartAriaLabelKey} />
        </div>
        <dl className="min-w-0 divide-y">
          {metrics.map((metric) => (
            <div
              key={metric.labelKey}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_auto_5.5rem]"
            >
              <dt className="text-muted-foreground max-sm:col-span-2">{tr(m, metric.labelKey)}</dt>
              <dd className="break-words font-semibold tabular-nums sm:text-right">
                {formatValue(metric.pair.current, metric.format, locale, m)}
              </dd>
              <dd className="text-right">
                <DeltaBadge pair={metric.pair} m={m} locale={locale} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <details className="border-y">
        <summary className="cursor-pointer py-4 text-sm font-semibold text-primary">
          {tr(m, 'adminAnalytics.showTable')}
        </summary>
        <div className="mb-4 overflow-hidden rounded-xl border">
          <Table className="workspace-records">
            <TableHeader>
              <TableRow>
                <TableHead>{tr(m, 'adminAnalytics.tableMetric')}</TableHead>
                <TableHead className="text-right">{tr(m, 'adminAnalytics.currentPeriod')}</TableHead>
                <TableHead className="text-right">{tr(m, 'adminAnalytics.previousPeriod')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {metrics.map((metric) => (
                <TableRow key={metric.labelKey}>
                  <TableCell>{tr(m, metric.labelKey)}</TableCell>
                  <TableCell
                    data-label={m.adminAnalytics.currentPeriod}
                    className="text-right tabular-nums"
                  >
                    {formatValue(metric.pair.current, metric.format, locale, m)}
                  </TableCell>
                  <TableCell
                    data-label={m.adminAnalytics.previousPeriod}
                    className="text-right tabular-nums"
                  >
                    {formatValue(metric.pair.previous, metric.format, locale, m)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </details>

      <details className="mb-4">
        <summary className="cursor-pointer py-4 text-sm font-semibold text-primary">
          {tr(m, snapshotTitleKey)}
        </summary>
        <dl className="grid gap-x-7 gap-y-4 rounded-2xl bg-mist p-5 dark:bg-muted sm:grid-cols-2 xl:grid-cols-3">
          {snapshot.map((row) => (
            <div
              key={row.labelKey}
              className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
            >
              <dt className="text-muted-foreground">{tr(m, row.labelKey)}</dt>
              <dd className="font-semibold tabular-nums">
                {formatValue(row.value, row.format ?? 'count', locale, m)}
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  )
}
