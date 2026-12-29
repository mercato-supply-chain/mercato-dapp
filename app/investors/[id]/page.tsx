import { notFound } from 'next/navigation'
import { getServerDictionary, getServerLocale, tr } from '@/lib/i18n/server'
import { ProfilePage, ProfileDeals } from '@/components/directory/profile-page'
import { createClient } from '@/lib/supabase/server'
import { getReputation } from '@/lib/reputation'
import { formatMoney } from '@/lib/i18n/format'
import { Mail, Phone } from 'lucide-react'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { getPublicInvestorProfile } from '@/lib/investors/directory'
import { InvestorReputationCard } from '@/components/investor-reputation-card'
import {
  fetchRecentProfileDeals,
  getInvestorDealAggregates,
  investorTotalsFromHistory,
} from '@/lib/profiles/deal-aggregates'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const locale = await getServerLocale()
  const m = await getDictionary(locale)
  const profile = await getPublicInvestorProfile(id)
  if (!profile) {
    return { title: tr(m, 'investorDetail.metaTitle') }
  }
  const name =
    profile.company_name ||
    profile.full_name ||
    profile.contact_name ||
    tr(m, 'investorDetail.fallbackName')
  return {
    title: `${name} | ${m.common.brand}`,
    description: tr(m, 'investorDetail.metaDescription', { name }),
  }
}

export default async function InvestorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const m = await getServerDictionary()
  const locale = await getServerLocale()

  // Headline stats come from a single-row aggregate query over the account's full
  // history; only the capped recent list transfers deal rows.
  const [profile, history, aggregates, reputation] = await Promise.all([
    getPublicInvestorProfile(id),
    fetchRecentProfileDeals(supabase, 'investor_id', id),
    getInvestorDealAggregates(supabase, id),
    getReputation(supabase, id),
  ])

  if (!profile) {
    notFound()
  }

  const totals = aggregates ?? investorTotalsFromHistory(history)
  const total = totals?.totalDeals ?? history.count
  const stakeAmount = Number(profile.stake_amount ?? 0)
  const displayName =
    profile.company_name || profile.full_name || profile.contact_name || m.investorDetail.fallbackName

  return (
    <ProfilePage
      kind="investors" row={profile} name={displayName} messages={m}
      metrics={[
        [m.investorDetail.statTotalDeployed, totals && formatMoney(locale, totals.totalDeployed)],
        [m.investorDetail.activeCapital, totals && formatMoney(locale, totals.activeVolume)],
        [m.investorDetail.statTotalDeals, total],
        [m.investorDetail.statActiveDeals, totals?.activeDeals],
        [m.investorDetail.statCompleted, totals?.completedDeals],
        [m.investorDetail.trustStake, stakeAmount > 0 ? formatMoney(locale, stakeAmount) : '—'],
      ]}
    >
      <div className="min-w-0">
        {!totals && <p role="status" className="mb-4 text-sm text-muted-foreground">{m.directory.unavailable}</p>}
        <ProfileDeals
          messages={m} locale={locale} deals={history.deals} count={total}
          title={m.investorDetail.fundedDealsTitle} description={m.investorDetail.fundedDealsDescription}
          empty={m.investorDetail.noDeals}
        />
      </div>
      <aside className="min-w-0 space-y-5">
        <InvestorReputationCard reputation={reputation} className="border-border bg-card" />
        <section className="rounded-2xl border p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">{m.investorDetail.contactTitle}</h2>
          <div className="space-y-3 text-sm">
            {profile.email && (
              <a href={`mailto:${profile.email}`} className="flex items-center gap-3 text-primary hover:underline">
                <Mail size={16} className="shrink-0" aria-hidden />{profile.email}
              </a>
            )}
            {profile.phone && (
              <a href={`tel:${profile.phone}`} className="flex items-center gap-3 text-primary hover:underline">
                <Phone size={16} className="shrink-0" aria-hidden />{profile.phone}
              </a>
            )}
            {!profile.email && !profile.phone && <p className="text-muted-foreground">{m.investorDetail.noContact}</p>}
          </div>
        </section>
      </aside>
    </ProfilePage>
  )
}
