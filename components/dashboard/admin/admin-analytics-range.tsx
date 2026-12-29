'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ANALYTICS_RANGE_KEYS, resolveRange } from '@/lib/admin/analytics-definitions'
import { useI18n } from '@/lib/i18n/provider'

/** URL-backed range picker: presets plus a custom UTC date range. */
export function AdminAnalyticsRange() {
  const { t } = useI18n()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const resolved = resolveRange(searchParams.get('range'), from, to)
  const currentKey = searchParams.get('range') === 'custom' ? 'custom' : resolved.key

  function apply(update: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString())
    update(params)
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div
        role="group"
        aria-label={t('adminAnalytics.rangeLabel')}
        className="flex flex-wrap gap-1 rounded-2xl bg-muted p-1 sm:rounded-full"
      >
        {ANALYTICS_RANGE_KEYS.map((key) => (
          <Button
            key={key}
            type="button"
            className="rounded-full px-3 sm:px-5"
            variant={currentKey === key ? 'default' : 'ghost'}
            size="sm"
            aria-pressed={currentKey === key}
            onClick={() =>
              apply((params) => {
                if (key === '30d') params.delete('range')
                else params.set('range', key)
                if (key !== 'custom') {
                  params.delete('from')
                  params.delete('to')
                }
              })
            }
          >
            {t(`adminAnalytics.ranges.${key}`)}
          </Button>
        ))}
      </div>

      {currentKey === 'custom' && (
        <>
          <div className="w-40">
            <Label htmlFor="analytics-from" className="mb-1.5 block text-xs">
              {t('adminAnalytics.customFrom')}
            </Label>
            <Input
              id="analytics-from"
              type="date"
              className="rounded-xl"
              key={searchParams.get('from')}
              defaultValue={searchParams.get('from') ?? ''}
              onChange={(event) =>
                apply((params) => {
                  if (event.target.value) params.set('from', event.target.value)
                  else params.delete('from')
                })
              }
            />
          </div>
          <div className="w-40">
            <Label htmlFor="analytics-to" className="mb-1.5 block text-xs">
              {t('adminAnalytics.customTo')}
            </Label>
            <Input
              id="analytics-to"
              type="date"
              className="rounded-xl"
              key={searchParams.get('to')}
              defaultValue={searchParams.get('to') ?? ''}
              onChange={(event) =>
                apply((params) => {
                  if (event.target.value) params.set('to', event.target.value)
                  else params.delete('to')
                })
              }
            />
          </div>
          {resolved.key !== 'custom' && (
            <p role="status" className="w-full text-sm text-amber-800 dark:text-amber-200">
              {t('adminTools.customHint')}
            </p>
          )}
        </>
      )}
    </div>
  )
}
