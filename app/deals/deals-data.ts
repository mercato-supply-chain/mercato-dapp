import type { SupabaseClient } from '@supabase/supabase-js'
import {
  fetchDealsBrowseMeta,
  fetchDealsBrowsePage,
  type DealBrowseFilters,
  type DealsBrowseMeta,
  type DealsBrowsePage,
} from '@/lib/deals/browse'

/**
 * Settled outcome of the summary/categories read. The promise handed to the
 * client island always resolves to one of these, so a failed read degrades the
 * summary strip instead of rejecting into the route error boundary.
 */
export type DealsBrowseMetaResult =
  | { ok: true; meta: DealsBrowseMeta }
  | { ok: false }

const MAX_FIXTURE_DELAY_MS = 30_000

interface MetaFixture {
  delayMs: number
  fail: boolean
}

/**
 * Dev-only knob for exercising the streaming boundaries without touching the
 * fetcher contract. Comma-separated tokens:
 *
 *   DEALS_META_FIXTURE=delay:3000       summary lands ~3s after the cards
 *   DEALS_META_FIXTURE=fail             summary read rejects
 *   DEALS_META_FIXTURE=delay:3000,fail  both
 *
 * Always ignored in production builds.
 */
function readMetaFixture(): MetaFixture | null {
  if (process.env.NODE_ENV === 'production') return null
  const raw = process.env.DEALS_META_FIXTURE?.trim()
  if (!raw) return null

  const fixture: MetaFixture = { delayMs: 0, fail: false }
  for (const token of raw.split(',').map((part) => part.trim().toLowerCase())) {
    if (token === 'fail') {
      fixture.fail = true
    } else if (token.startsWith('delay:')) {
      const ms = Number(token.slice('delay:'.length))
      if (Number.isFinite(ms) && ms > 0) {
        fixture.delayMs = Math.min(Math.floor(ms), MAX_FIXTURE_DELAY_MS)
      }
    }
  }
  return fixture.delayMs > 0 || fixture.fail ? fixture : null
}

async function applyMetaFixture(fixture: MetaFixture | null): Promise<void> {
  if (!fixture) return
  if (fixture.delayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, fixture.delayMs))
  }
  if (fixture.fail) {
    throw new Error('DEALS_META_FIXTURE: simulated metadata failure')
  }
}

const EMPTY_PAGE: DealsBrowsePage = {
  deals: [],
  page: 1,
  hasMore: false,
  matchCount: 0,
}

/**
 * First page of cards for the requested filters. Falls back to an empty page
 * on failure, matching the behaviour of the previous blocking fetch.
 */
export function loadDealsBrowsePage(
  client: Promise<SupabaseClient>,
  filters: DealBrowseFilters,
): Promise<DealsBrowsePage> {
  return client
    .then((supabase) => fetchDealsBrowsePage(supabase, filters))
    .catch((error: unknown) => {
      console.error('[app/deals] initial deals page fetch failed', error)
      return EMPTY_PAGE
    })
}

/** Summary tiles and category options, settled into a {@link DealsBrowseMetaResult}. */
export function loadDealsBrowseMeta(
  client: Promise<SupabaseClient>,
): Promise<DealsBrowseMetaResult> {
  const fixture = readMetaFixture()
  return client
    .then(async (supabase) => {
      await applyMetaFixture(fixture)
      return fetchDealsBrowseMeta(supabase)
    })
    .then(
      (meta): DealsBrowseMetaResult => ({ ok: true, meta }),
      (error: unknown): DealsBrowseMetaResult => {
        console.error('[app/deals] deals summary fetch failed', error)
        return { ok: false }
      },
    )
}
