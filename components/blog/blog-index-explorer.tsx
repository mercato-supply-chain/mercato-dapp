'use client'

import { useState } from 'react'
import { Search, SearchX } from 'lucide-react'
import { BlogPostCard, type Summary } from './blog-post-card'
import { Input } from '@/components/ui/input'
import type { Locale } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'
import { normalizeSearch } from '@/components/directory/normalize-search'

const filters = ['all', 'pyme', 'supplier', 'investor'] as const
type Audience = typeof filters[number]
export type BlogExplorerCopy = {
  tabs: Record<Audience, string>
  search: string
  clear: string
  empty: string
  filter: string
  articles: string
}

function query(audience: Audience, search: string) {
  const params = new URLSearchParams()
  if (audience !== 'all') params.set('audience', audience)
  if (search) params.set('q', search)
  return params.size ? `?${params}` : ''
}

export function BlogIndexExplorer({ posts, locale, copy, initialAudience, initialQuery }: {
  posts: Summary[]
  locale: Locale
  copy: BlogExplorerCopy
  initialAudience?: string
  initialQuery?: string
}) {
  const [active, setActive] = useState<Audience>(filters.find((key) => key === initialAudience) ?? 'all')
  const [search, setSearch] = useState(initialQuery ?? '')
  const needle = normalizeSearch(search)
  const matches = posts.filter((post) =>
    (active === 'all' || post.audience === active || post.audience === 'all') &&
    (!needle || [post.title, post.excerpt, ...post.tags].some((text) => normalizeSearch(text).includes(needle))))
  const suffix = query(active, search)
  const featured = !needle && matches[0]

  function update(audience: Audience, text: string) {
    setActive(audience)
    setSearch(text)
    const url = new URL(window.location.href)
    url.searchParams.delete('audience')
    url.searchParams.delete('q')
    new URLSearchParams(query(audience, text)).forEach((value, key) => url.searchParams.set(key, value))
    window.history.replaceState(null, '', url)
  }

  return (
    <section aria-label={copy.articles}>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4 sm:mb-9">
        <div role="group" aria-label={copy.filter} className="inline-flex max-w-full flex-wrap gap-0.5 rounded-3xl bg-muted/75 p-1 max-[370px]:grid max-[370px]:w-full max-[370px]:grid-cols-2">
          {filters.map((key) => (
            <button key={key} type="button" aria-pressed={active === key} onClick={() => update(key, search)}
              className={cn('min-h-10 rounded-full px-2 text-xs font-medium transition-colors min-[440px]:px-4 sm:px-5 sm:text-sm',
                active === key ? 'bg-evergreen text-white' : 'text-muted-foreground hover:text-primary')}>
              {copy.tabs[key]}
            </button>
          ))}
        </div>
        <div className="relative w-full md:max-w-64 lg:max-w-80">
          <Search className="absolute left-4 top-3.5 size-4 text-muted-foreground" aria-hidden />
          <Input type="search" className="h-11 rounded-full pl-11 pr-4" aria-label={copy.search} placeholder={copy.search}
            value={search} onChange={(e) => update(active, e.target.value)} />
        </div>
      </div>
      <span role="status" className="sr-only">{copy.articles} · {matches.length}</span>
      {featured && <BlogPostCard post={featured} locale={locale} featured suffix={suffix} />}
      {matches.length ? (
        <div className={cn('grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3',
          featured && 'mt-10 border-t pt-10 sm:mt-12 sm:pt-12')}>
          {matches.slice(featured ? 1 : 0).map((post) => (
            <BlogPostCard key={post.slug} post={post} locale={locale} suffix={suffix} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-mist p-10 text-center dark:bg-muted">
          <SearchX className="mx-auto mb-4 text-primary" aria-hidden />
          <h2 className="text-lg font-medium">{copy.empty}</h2>
          <button className="mt-3 min-h-10 font-medium text-primary hover:underline" onClick={() => update('all', '')}>{copy.clear}</button>
        </div>
      )}
    </section>
  )
}
