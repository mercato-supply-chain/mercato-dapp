import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getServerDictionary, getServerLocale, tr } from '@/lib/i18n/server'
import { ProfilePage, ProfileDeals } from '@/components/directory/profile-page'
import { createClient } from '@/lib/supabase/server'
import { getReputation } from '@/lib/reputation'
import { formatMoney } from '@/lib/i18n/format'
import { languageAlternates } from '@/lib/i18n/config'
import { ReputationSummaryCard } from '@/components/reputation-summary-card'
import { computePymeReputation } from '@/lib/pyme-reputation'
import { ReputationTooltip } from '@/components/reputation-tooltip'
import { getPublicPymeProfile } from '@/lib/pymes/directory'
import { createServiceClient } from '@/lib/supabase/service'
import {
  computeCompletionRate,
  fetchRecentProfileDeals,
  getPymeDealAggregates,
  pymeTotalsFromHistory,
} from '@/lib/profiles/deal-aggregates'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const profile = await getPublicPymeProfile(id)
  if (!profile) {
    return { title: 'PyME Not Found | Mercato' }
  }
  const displayName =
    profile.company_name || profile.full_name || profile.contact_name || 'PyME'
  const desc = profile.bio || `PyME profile for ${displayName} on Mercato.`
  return {
    title: `${displayName} | Mercato PyMEs`,
    description: desc,
    openGraph: {
      title: `${displayName} | Mercato`,
      description: desc,
      type: 'website',
    },
    alternates: {
      canonical: `/pymes/${id}`,
      languages: languageAlternates(`/pymes/${id}`),
    },
  }
}

export default async function SmbDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const serviceSupabase = createServiceClient()
  const m = await getServerDictionary()
  const locale = await getServerLocale()

  // Headline stats and reputation inputs come from a single-row aggregate query
  // over the PyME's full history; only the capped recent list transfers deal rows.
  const [profile, history, aggregates, reputation] = await Promise.all([
    getPublicPymeProfile(id),
    fetchRecentProfileDeals(serviceSupabase, 'pyme_id', id),
    getPymeDealAggregates(serviceSupabase, id),
    getReputation(supabase, id),
  ])

  if (!profile) notFound()

  const { data: referringSupplier } =
    'referred_by_supplier_id' in profile && profile.referred_by_supplier_id
      ? await serviceSupabase
          .from('supplier_companies')
          .select('id, company_name')
          .eq('id', profile.referred_by_supplier_id)
          .maybeSingle()
      : { data: null }

  const totals = aggregates ?? pymeTotalsFromHistory(history)
  const total = totals?.totalDeals ?? history.count
  const completion = totals && computeCompletionRate(totals.completedDeals, totals.fundedDeals)
  const trackRecord = totals && computePymeReputation(totals.reputationStats)
  const stakeAmount = Number(profile.stake_amount ?? 0)
  const displayName =
    profile.company_name || profile.full_name || profile.contact_name || m.smbDetail.fallbackSmb

  return (
    <ProfilePage
      kind="pymes" row={profile} name={displayName} messages={m}
      extra={referringSupplier && (
        <Link href={`/suppliers/${referringSupplier.id}`} className="inline-block text-sm font-medium text-primary hover:underline">
          {tr(m, 'smbDetail.referredBySupplier', { company: referringSupplier.company_name })}
        </Link>
      )}
      action={trackRecord && (
        <div>
          <p className="text-sm text-muted-foreground">{m.directory.trackRecord}</p>
          <div className="mt-1 flex items-center gap-1.5 font-semibold text-primary">
            {m.directory.tiers[trackRecord.tier]}
            <ReputationTooltip reputation={trackRecord} align="end" />
          </div>
        </div>
      )}
      metrics={[
        [m.smbDetail.statDealsMercato, total],
        [m.smbDetail.statActiveDeals, totals?.activeDeals],
        [m.smbDetail.statTotalRepaid, totals && formatMoney(locale, totals.totalRepaid)],
        [m.smbDetail.statCompletionRate, completion != null ? `${completion}%` : '—'],
        [m.smbDetail.statTrustStake, stakeAmount > 0 ? formatMoney(locale, stakeAmount) : '—'],
      ]}
    >
      <div className="min-w-0">
        {!totals && <p role="status" className="mb-4 text-sm text-muted-foreground">{m.directory.unavailable}</p>}
        <ProfileDeals
          messages={m} locale={locale} deals={history.deals} count={total}
          title={m.smbDetail.dealsTitle} description={m.smbDetail.dealsDescription}
          empty={m.smbDetail.noDealsYet}
        />
      </div>
      <ReputationSummaryCard reputation={reputation} className="min-w-0 border-border bg-card" />
    </ProfilePage>
  )
}
