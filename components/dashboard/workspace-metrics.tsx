import { cn } from '@/lib/utils'

type WorkspaceMetricsProps = {
  items: { label: string; value: string | number }[]
  columns: 3 | 4 | 5
}

/** One shared summary for the supplier activity and referral reports. */
export function WorkspaceMetrics({ items, columns }: WorkspaceMetricsProps) {
  return (
    <dl
      className={cn(
        'grid gap-x-6 gap-y-5 rounded-2xl bg-mist p-5 dark:bg-muted sm:grid-cols-2 sm:p-6',
        columns === 3 && 'lg:grid-cols-3',
        columns === 4 && 'xl:grid-cols-4',
        columns === 5 && 'xl:grid-cols-[repeat(4,minmax(0,1fr))_1.4fr]',
      )}
    >
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 sm:flex-col sm:justify-start"
        >
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-2xl font-semibold tabular-nums tracking-tight text-pine [overflow-wrap:anywhere] dark:text-foreground sm:mt-auto">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
