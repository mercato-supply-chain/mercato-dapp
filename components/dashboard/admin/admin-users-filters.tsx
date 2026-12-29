'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useI18n } from '@/lib/i18n/provider'

const ALL = 'all'

type FilterSelect = {
  param: string
  labelKey: string
  options: { value: string; labelKey: string }[]
}

const FILTER_SELECTS: FilterSelect[] = [
  {
    param: 'role',
    labelKey: 'adminUsers.filters.role',
    options: [
      { value: 'pyme', labelKey: 'adminUsers.roles.pyme' },
      { value: 'investor', labelKey: 'adminUsers.roles.investor' },
      { value: 'supplier', labelKey: 'adminUsers.roles.supplier' },
      { value: 'admin', labelKey: 'adminUsers.roles.admin' },
    ],
  },
  {
    param: 'verification',
    labelKey: 'adminUsers.filters.verification',
    options: [
      { value: 'verified', labelKey: 'adminUsers.verification.verified' },
      { value: 'unverified', labelKey: 'adminUsers.verification.unverified' },
    ],
  },
  {
    param: 'onboarding',
    labelKey: 'adminUsers.filters.onboarding',
    options: [
      { value: 'completed', labelKey: 'adminUsers.onboarding.completed' },
      { value: 'incomplete', labelKey: 'adminUsers.onboarding.incomplete' },
      { value: 'legacy', labelKey: 'adminUsers.onboarding.legacy' },
    ],
  },
  {
    param: 'wallet',
    labelKey: 'adminUsers.filters.wallet',
    options: [
      { value: 'connected', labelKey: 'adminUsers.wallet.connected' },
      { value: 'none', labelKey: 'adminUsers.wallet.none' },
      { value: 'pollar', labelKey: 'adminUsers.wallet.pollar' },
      { value: 'stellar-wallets-kit', labelKey: 'adminUsers.wallet.swk' },
    ],
  },
  {
    param: 'sort',
    labelKey: 'adminUsers.filters.sort',
    options: [
      { value: 'newest', labelKey: 'adminUsers.sort.newest' },
      { value: 'oldest', labelKey: 'adminUsers.sort.oldest' },
      { value: 'recently_updated', labelKey: 'adminUsers.sort.recentlyUpdated' },
    ],
  },
]

/** URL-backed search + filters for the admin user directory. */
export function AdminUsersFilters() {
  const { t } = useI18n()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const moreFilters = ['onboarding', 'wallet', 'from', 'to']
  const activeCount = moreFilters.filter((key) => searchParams.has(key)).length
  const [expanded, setExpanded] = useState(activeCount > 0)
  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function replaceParams(update: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString())
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (search.trim()) params.set('q', search.trim())
    else params.delete('q')
    update(params)
    params.delete('page')
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  function onSearchChange(value: string) {
    setSearch(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      replaceParams((params) => {
        if (value.trim()) params.set('q', value.trim())
        else params.delete('q')
      })
    }, 350)
  }

  const hasFilters = Boolean(
    search || activeCount || FILTER_SELECTS.some((f) => searchParams.has(f.param)),
  )
  function select(filter: FilterSelect) {
    const current = searchParams.get(filter.param) ?? (filter.param === 'sort' ? 'newest' : ALL)
    return (
      <div key={filter.param} className="min-w-0">
        <Label className="mb-1.5 block text-xs" htmlFor={`admin-users-${filter.param}`}>
          {t(filter.labelKey)}
        </Label>
        <Select
          value={current}
          onValueChange={(value) =>
            replaceParams((params) => {
              if (value === ALL) params.delete(filter.param)
              else params.set(filter.param, value)
            })
          }
        >
          <SelectTrigger
            className="h-11 min-w-0 rounded-xl [&>span]:truncate"
            id={`admin-users-${filter.param}`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {filter.param !== 'sort' && (
              <SelectItem value={ALL}>{t('adminUsers.filters.all')}</SelectItem>
            )}
            {filter.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {t(option.labelKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid items-end gap-3 grid-cols-2 xl:grid-cols-[minmax(12rem,2fr)_1fr_1fr_1fr_auto]">
        <div className="min-w-0 col-span-2 xl:col-span-1">
          <Label htmlFor="admin-users-search" className="mb-1.5 block text-xs">
            {t('adminUsers.filters.search')}
          </Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="admin-users-search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={t('adminUsers.filters.searchPlaceholder')}
              type="search"
              className="h-11 rounded-xl pl-9"
            />
          </div>
        </div>

        {FILTER_SELECTS.filter((f) => !moreFilters.includes(f.param)).map(select)}
        <Button
          variant={expanded || activeCount ? 'secondary' : 'outline'}
          aria-expanded={expanded}
          aria-controls="more-filters"
          className="h-11 min-w-0 px-2"
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontal />
          {t('adminTools.filters')}
          {activeCount ? ' (' + activeCount + ')' : ''}
        </Button>
      </div>
      <div id="more-filters" hidden={!expanded}>
        <div className="grid gap-3 rounded-2xl bg-mist p-4 dark:bg-muted sm:grid-cols-2 xl:grid-cols-4">
          {FILTER_SELECTS.filter((f) => moreFilters.includes(f.param)).map(select)}
          <div className="min-w-0">
            <Label htmlFor="admin-users-from" className="mb-1.5 block text-xs">
              {t('adminUsers.filters.signupFrom')}
            </Label>
            <Input
              id="admin-users-from"
              type="date"
              className="h-11 min-w-0 rounded-xl"
              key={searchParams.get('from')}
              defaultValue={searchParams.get('from') ?? ''}
              onChange={(event) =>
                replaceParams((params) => {
                  if (event.target.value) params.set('from', event.target.value)
                  else params.delete('from')
                })
              }
            />
          </div>
          <div className="min-w-0">
            <Label htmlFor="admin-users-to" className="mb-1.5 block text-xs">
              {t('adminUsers.filters.signupTo')}
            </Label>
            <Input
              id="admin-users-to"
              type="date"
              className="h-11 min-w-0 rounded-xl"
              key={searchParams.get('to')}
              defaultValue={searchParams.get('to') ?? ''}
              onChange={(event) =>
                replaceParams((params) => {
                  if (event.target.value) params.set('to', event.target.value)
                  else params.delete('to')
                })
              }
            />
          </div>
        </div>
      </div>
      {hasFilters && (
        <button
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          onClick={() => {
            setSearch('')
            replaceParams((params) => {
              for (const key of ['q', 'from', 'to', ...FILTER_SELECTS.map((f) => f.param)])
                params.delete(key)
            })
          }}
        >
          <X className="size-4" />
          {t('adminTools.clear')}
        </button>
      )}
    </div>
  )
}
