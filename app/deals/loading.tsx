import { getServerDictionary } from '@/lib/i18n/server'
import { DealsShell } from './deals-shell'
import {
  DealsFiltersSkeleton,
  DealsResultsSkeleton,
  DealsSummarySkeleton,
} from './deals-skeleton'

/** Shown during client-side route transitions into /deals.
 *  Uses the same shell as the page so Navigation and the header do not jump. */
export default async function DealsLoading() {
  const messages = await getServerDictionary()

  return (
    <DealsShell messages={messages}>
      <DealsSummarySkeleton />
      <DealsFiltersSkeleton />
      <DealsResultsSkeleton />
    </DealsShell>
  )
}
