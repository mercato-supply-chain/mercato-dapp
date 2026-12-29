'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowDownWideNarrow, ArrowLeft, BadgeCheck, Search, SearchX, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useI18n } from '@/lib/i18n/provider'
import { LATAM_COUNTRIES, SECTORS } from '@/lib/constants'
import { PRODUCT_CATEGORIES, getLocalizedCategoryLabel } from '@/lib/categories'
import { cn } from '@/lib/utils'
import type { DirectoryKind } from './directory-page'
import { type Business, businessName, countryName, sectorName } from './business-identity'
import { normalizeSearch } from './normalize-search'

const defaults = { q: '', country: 'all', sector: 'all', category: 'all', verified: '', sort: 'default' }
type Filters = typeof defaults

function filterQuery(filters: Filters) {
  const query = new URLSearchParams()
  for (const key of Object.keys(defaults) as (keyof Filters)[]) {
    if (filters[key] !== defaults[key]) query.set(key, filters[key])
  }
  return query.size ? `?${query}` : ''
}

export function DirectoryBack({ kind, label }: { kind: DirectoryKind; label: string }) {
  const params = useSearchParams()
  const filters = { ...defaults }
  for (const key of Object.keys(filters) as (keyof Filters)[]) filters[key] = params.get(key) ?? filters[key]
  return (
    <Link href={`/${kind}${filterQuery(filters)}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
      <ArrowLeft size={16} aria-hidden />{label}
    </Link>
  )
}

function Dropdown({ label, options, value, onChange, sort, shortLabel }: {
  label: string
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  sort?: boolean
  shortLabel?: string
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={cn(
        'min-w-0 gap-2 text-left [&>span]:truncate',
        sort ? 'h-10 w-auto max-w-full rounded-full border-0 bg-transparent px-2 text-primary shadow-none'
          : 'h-12 rounded-xl bg-background px-3 sm:px-4',
      )}>
        {sort && <ArrowDownWideNarrow size={16} className="shrink-0" aria-hidden />}
        {shortLabel && value === 'all'
          ? <span><span className="sm:hidden">{shortLabel}</span><span className="hidden sm:inline">{options[0].label}</span></span>
          : <SelectValue />}
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

type DirectoryItem = Business & { categories?: string[] | null }

type DirectoryBrowserProps<T extends DirectoryItem> = {
  kind: DirectoryKind
  rows: T[]
  sorts: { key: string; label: string; value: (item: T) => number }[]
  children: (item: T, href: string) => ReactNode
}

export function DirectoryBrowser<T extends DirectoryItem>({ kind, rows, sorts, children }: DirectoryBrowserProps<T>) {
  const { t, locale, messages: m } = useI18n()
  const params = useSearchParams()
  const suppliers = kind === 'suppliers'
  const page = m[`${kind}Page`]
  const countries = LATAM_COUNTRIES.map(({ value }) => ({ value, label: countryName(value, m) }))
  const sectors = SECTORS.map(({ value }) => ({ value, label: sectorName(value, m) }))
  const categories = PRODUCT_CATEGORIES.map(({ value }) => ({ value, label: getLocalizedCategoryLabel(value, m) }))
  const ordering = [
    { value: 'default', label: m.directory.defaultOrder },
    { value: 'name', label: m.directory.nameOrder },
    ...sorts.map(({ key, label }) => ({ value: key, label })),
  ]

  const [filters, setFilters] = useState<Filters>(() => {
    const option = (key: keyof Filters, choices: { value: string }[]) =>
      choices.find(({ value }) => value === params.get(key))?.value ?? defaults[key]
    return {
      q: params.get('q') ?? '',
      country: option('country', countries),
      sector: option('sector', sectors),
      category: suppliers ? option('category', categories) : 'all',
      verified: params.get('verified') === '1' ? '1' : '',
      sort: option('sort', ordering),
    }
  })

  function update(patch: Partial<Filters>) {
    const next = { ...filters, ...patch }
    setFilters(next)
    // Keep a return visit filtered without navigating or adding a history entry per keystroke.
    const url = new URL(window.location.href)
    for (const key of Object.keys(defaults)) url.searchParams.delete(key)
    new URLSearchParams(filterQuery(next)).forEach((value, key) => url.searchParams.set(key, value))
    window.history.replaceState(null, '', url)
  }

  const needle = normalizeSearch(filters.q)
  const filtered = rows.filter((item) => {
    if (filters.verified && !item.verified) return false
    if (filters.sector !== 'all' && filters.sector !== item.sector) return false
    if (filters.country !== 'all' && filters.country !== item.country) return false
    if (filters.category !== 'all' && !item.categories?.includes(filters.category)) return false
    if (!needle) return true
    return [
      item.company_name, item.full_name, item.contact_name, item.bio,
      item.country && countryName(item.country, m), item.sector && sectorName(item.sector, m),
      ...(item.categories ?? []).map((key) => getLocalizedCategoryLabel(key, m)),
    ].some((text) => text && normalizeSearch(text).includes(needle))
  })
  const sort = sorts.find(({ key }) => key === filters.sort)
  if (sort) filtered.sort((a, b) => sort.value(b) - sort.value(a))
  if (filters.sort === 'name') filtered.sort((a, b) => businessName(a, '').localeCompare(businessName(b, ''), locale))

  const chips = [
    { key: 'q', text: filters.q, aria: m.suppliersPage.clearSearchAria },
    { key: 'country', text: countries.find((c) => c.value === filters.country)?.label, aria: m.suppliersPage.removeCountryFilter },
    { key: 'sector', text: sectors.find((s) => s.value === filters.sector)?.label, aria: m.suppliersPage.removeSectorFilter },
    { key: 'category', text: categories.find((c) => c.value === filters.category)?.label, aria: m.suppliersPage.removeCategoryFilter },
  ] as const
  const active = chips.some(({ text }) => text) || Boolean(filters.verified)
  const clear = () => update({ ...defaults, sort: filters.sort })
  const suffix = filterQuery(filters)
  const total = filtered.length
  const result = suppliers
    ? `${total} ${total === 1 ? m.suppliersPage.supplierOne : m.suppliersPage.supplierMany}`
    : t(`${kind}Page.${total === 1 ? 'foundOne' : 'foundMany'}`, { count: total })
  const [announcement, setAnnouncement] = useState(result)
  useEffect(() => {
    const timer = setTimeout(() => setAnnouncement(result), 300)
    return () => clearTimeout(timer)
  }, [result])
  const verified = rows.filter((row) => row.verified).length
  const countryCount = new Set(rows.map((item) => item.country).filter(Boolean)).size

  return (
    <>
      <div className={cn(
        'grid grid-cols-2 gap-2 rounded-2xl bg-mist p-3 dark:bg-muted sm:gap-3 sm:p-4',
        suppliers ? 'md:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,13rem))]' : 'md:grid-cols-[minmax(0,1fr)_repeat(2,minmax(0,13rem))]',
      )}>
        <div className={cn('relative col-span-full', suppliers ? 'lg:col-span-1' : 'md:col-span-1')}>
          <Search className="pointer-events-none absolute left-4 top-4 size-4 text-muted-foreground" aria-hidden />
          <Input type="search" aria-label={page.searchAria} placeholder={page.searchPlaceholder}
            className="h-12 rounded-xl pl-11" value={filters.q} onChange={(event) => update({ q: event.target.value })} />
        </div>
        <Dropdown label={page.filterCountryAria} shortLabel={page.countryPlaceholder} value={filters.country} onChange={(country) => update({ country })}
          options={[{ value: 'all', label: page.allCountries }, ...countries]} />
        <Dropdown label={page.filterSectorAria} shortLabel={page.sectorPlaceholder} value={filters.sector} onChange={(sector) => update({ sector })}
          options={[{ value: 'all', label: page.allSectors }, ...sectors]} />
        {suppliers && (
          <div className="col-span-full md:col-span-1">
            <Dropdown label={m.suppliersPage.categoryGroupAria} value={filters.category} onChange={(category) => update({ category })}
              options={[{ value: 'all', label: m.directory.categories }, ...categories]} />
          </div>
        )}
      </div>
      {active && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {chips.map(({ key, text, aria }) => text && (
            <button type="button" key={key} aria-label={`${aria} · ${text}`} onClick={() => update({ [key]: defaults[key] })}
              className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-full bg-muted px-3 text-sm hover:text-primary">
              <span className="truncate">{text}</span><X size={14} className="shrink-0" aria-hidden />
            </button>
          ))}
          <Button variant="ghost" size="sm" onClick={clear} className="rounded-full text-primary">{m.suppliersPage.clearAll}</Button>
        </div>
      )}

      <div className="my-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-semibold">{result}</span>
          {suppliers && <span className="text-muted-foreground">
            {active && `${m.suppliersPage.totalSuppliers} ${rows.length} · `}
            {t('directory.supplierStats', { verified, countries: countryCount })}
          </span>}
        </div>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic>{announcement}</span>
        <div className="flex max-w-full flex-wrap items-center gap-x-2 max-sm:[&_button]:px-1 max-sm:[&_button]:text-xs">
          <button
            type="button"
            aria-pressed={Boolean(filters.verified)}
            onClick={() => update({ verified: filters.verified ? '' : '1' })}
            className="inline-flex min-h-10 items-center gap-2 rounded-full px-2 font-medium text-muted-foreground hover:text-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
          >
            <BadgeCheck className="size-4" aria-hidden /> {m.directory.onlyVerified}
          </button>
          <Dropdown sort label={m.directory.sort} value={filters.sort} options={ordering} onChange={(value) => update({ sort: value })} />
        </div>
      </div>
      {total ? (
        <div className={cn('grid gap-5 md:grid-cols-2', rows.length > 2 && 'lg:grid-cols-3')}>
          {filtered.map((row) => children(row, `/${kind}/${row.id}${suffix}`))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed px-6 py-14 text-center">
          <SearchX size={26} className="mx-auto mb-4 text-primary" aria-hidden />
          <h2 className="text-lg font-semibold">{'emptyTitle' in page ? page.emptyTitle : page.noResultsTitle}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {active ? m.suppliersPage.noResultsFiltered : 'emptyNoJoined' in page ? page.emptyNoJoined : page.noResultsEmpty}
          </p>
          {active && <Button variant="outline" className="mt-5" onClick={clear}>{m.common.clearFilters}</Button>}
        </div>
      )}
    </>
  )
}
