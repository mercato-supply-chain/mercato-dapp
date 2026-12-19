import { DealsBrowse } from './deals-browse'
import { loadDealsBrowseMeta, loadDealsBrowsePage } from './deals-data'
import { DealsShell } from './deals-shell'
import { languageAlternates } from '@/lib/i18n/config'
import { getServerDictionary } from '@/lib/i18n/server'
import { JsonLd } from '@/components/seo/json-ld'
import { createClient } from '@/lib/supabase/server'
import {
  dealBrowseCacheKey,
  parseDealsBrowseParams,
  type DealBrowseFilters,
} from '@/lib/deals/browse'

export async function generateMetadata() {
  return {
    title: 'Browse Deals | Mercato Supply Chain Finance',
    description: 'Explore live supply chain invoice financing deals in Latin America. Support PyMEs and earn short-term yield secured by smart contracts.',
    alternates: {
      canonical: '/deals',
      languages: languageAlternates('/deals'),
    },
  }
}

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  'itemListElement': [
    {
      '@type': 'ListItem',
      'position': 1,
      'name': 'Home',
      'item': 'https://mercato.app',
    },
    {
      '@type': 'ListItem',
      'position': 2,
      'name': 'Deals',
      'item': 'https://mercato.app/deals',
    },
  ],
}

/**
 * Server Component: renders the marketplace shell right away and starts the
 * first-page and summary reads in parallel without awaiting them. Each read is
 * resolved beneath its own Suspense boundary inside the client island, so the
 * first page of cards still arrives as server HTML and a slow (or failed)
 * summary never holds it back.
 */
export default async function DealsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [messages, params] = await Promise.all([getServerDictionary(), searchParams])
  const filters: DealBrowseFilters = parseDealsBrowseParams(params)

  const supabase = createClient()
  const pagePromise = loadDealsBrowsePage(supabase, filters)
  const metaPromise = loadDealsBrowseMeta(supabase)

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <DealsShell messages={messages}>
        {/* Keyed by the URL filters so a server-driven navigation (e.g. a link to
            /deals?status=open) remounts the island with matching state and promises. */}
        <DealsBrowse
          key={dealBrowseCacheKey(filters)}
          initialPage={pagePromise}
          meta={metaPromise}
          initialFilters={filters}
        />
      </DealsShell>
    </>
  )
}
