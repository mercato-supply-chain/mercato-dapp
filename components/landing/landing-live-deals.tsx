import Link from 'next/link'
import { getLandingDealsFeed, dealToFeedItem, illustrativeToFeed, localizeLandingFeedItem } from '@/lib/landing/landing-deal-feed'
import { LandingDealCard } from '@/components/landing/landing-deal-card'
import { Button } from '@/components/ui/button'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { getServerLocale, tr } from '@/lib/i18n/server'
import { createPublicClient } from '@/lib/supabase/public'

export async function LandingLiveDeals() {
  const localePromise = getServerLocale()
  const dealsPromise = getLandingDealsFeed(createPublicClient())
  const locale = await localePromise
  const [t, deals] = await Promise.all([getDictionary(locale), dealsPromise])

  const feed =
    deals.length > 0 ? deals.map(dealToFeedItem) : illustrativeToFeed()

  const localizedFeed = feed.map((item) =>
    localizeLandingFeedItem(item, (key, params) => tr(t, key, params)),
  )
  const hasLive = deals.length > 0

  return (
    <section
      id="live-deals"
      className="landing-section-anchor bg-background py-16 md:py-20"
      aria-labelledby="live-deals-heading"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="mb-8 flex flex-col items-start gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            {!hasLive && <p className="mb-2 font-medium">{t.landing.liveDeals.badgeActivity}</p>}
            <h2 id="live-deals-heading" className="market-heading mb-3">
              {tr(t, 'landing.liveDeals.titlePrefix')} {tr(t, 'landing.liveDeals.titleAccent')}
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground md:text-lg">
              {tr(t, 'landing.liveDeals.description')}
            </p>
          </div>
          <Button asChild variant="outline" className="h-12 rounded-full px-6">
            <Link href="/deals">{tr(t, 'landing.liveDeals.cta')}</Link>
          </Button>
        </div>

        <div className="grid auto-rows-fr border-t border-border">
          {localizedFeed.map((item) => (
            <LandingDealCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </section>
  )
}
