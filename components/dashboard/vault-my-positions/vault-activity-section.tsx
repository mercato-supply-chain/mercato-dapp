import { intlLocales, formatLocalizedDate } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowDownToLine, ArrowUpFromLine, ArrowUpRight, ExternalLink } from 'lucide-react'
import { VaultSectionHeader } from '@/components/dashboard/vault-ui'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDecimal } from '@/lib/format'
import type { VaultActivityEntry } from '@/lib/stellar/vault-activity'
import { cn } from '@/lib/utils'

const INITIAL_VISIBLE_COUNT = 10
const LOAD_MORE_INCREMENT = 10

export type VaultActivitySectionProps = {
  activity: VaultActivityEntry[]
  isLoading: boolean
  isLoadingMore?: boolean
  activityError: string | null
  hasMore?: boolean
  supplySymbol: string
  onRetry: () => void
  onLoadMore?: () => void
}

export function VaultActivitySection({
  activity,
  isLoading,
  isLoadingMore,
  activityError,
  hasMore,
  supplySymbol,
  onRetry,
  onLoadMore,
}: VaultActivitySectionProps) {
  const { t, locale, messages: { treasury: m } } = useI18n()
  const activityKey = activity.map((entry) => entry.id).join(',')
  const [prevActivityKey, setPrevActivityKey] = useState(activityKey)
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT)

  if (activityKey !== prevActivityKey) {
    setPrevActivityKey(activityKey)
    setVisibleCount(INITIAL_VISIBLE_COUNT)
  }

  return (
    <Card className="border-border/70 shadow-sm">
      <CardContent className="p-5 sm:p-6">
        <VaultSectionHeader
          title={m.history}
          description={m.historyBody}
        />

        {activityError && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <span>{activityError}</span>
            <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={onRetry}>
              {m.retry}
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : activity.length === 0 && !activityError ? (
          <p className="rounded-xl border border-dashed border-border/80 px-4 py-10 text-center text-sm text-muted-foreground">
            {m.noHistory}
          </p>
        ) : activity.length === 0 ? null : (
          <div className="overflow-hidden rounded-2xl border border-border/70">
            <ul className="divide-y divide-border">
              {activity.slice(0, visibleCount).map((entry) => (
                <li key={entry.id}>
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                          entry.kind === 'deposit'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
                        )}
                      >
                        {entry.kind === 'deposit' ? (
                          <ArrowDownToLine className="h-4 w-4" aria-hidden />
                        ) : (
                          <ArrowUpFromLine className="h-4 w-4" aria-hidden />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium capitalize">{entry.kind === 'deposit' ? m.depositNoun : m.withdrawNoun}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatLocalizedDate(entry.createdAt, locale, { dateStyle: 'long' })}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-4">
                      <div className="text-right">
                        <p className="font-semibold tabular-nums">
                          {entry.kind === 'deposit' ? '+' : '−'}
                          {formatDecimal(entry.amountDisplay, { maxFractionDigits: 7 }, intlLocales[locale])}{' '}
                          <span className="text-xs font-normal text-muted-foreground">{supplySymbol}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {entry.transactionHash.slice(0, 8)}…
                        </p>
                      </div>
                      <Link
                        href={entry.explorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label={m.tx}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {visibleCount < activity.length ? (
              <div className="flex justify-center border-t border-border/70 px-4 py-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() =>
                    setVisibleCount((prev) =>
                      Math.min(prev + LOAD_MORE_INCREMENT, activity.length),
                    )
                  }
                >
                  {m.loadMore} ({activity.length - visibleCount})
                </Button>
              </div>
            ) : activity.length > 0 ? (
              <p className="border-t border-border/70 px-4 py-3 text-center text-xs text-muted-foreground">
                {m.end}
              </p>
            ) : null}
          </div>
        )}

        {!isLoading && hasMore && (
          <div className="flex justify-center pt-3">
            {isLoadingMore ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                {m.loading}
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={onLoadMore}
              >
                {m.loadMore}
              </Button>
            )}
          </div>
        )}

        {!isLoading && activity.length > 0 && (
          <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            {t('treasury.activityUnit', { symbol: supplySymbol })}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
