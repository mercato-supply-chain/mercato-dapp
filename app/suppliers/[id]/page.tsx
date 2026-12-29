import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getServerDictionary, getServerLocale, tr } from '@/lib/i18n/server'
import { ProfilePage, ProfileDeals } from '@/components/directory/profile-page'
import { ArrowRight } from 'lucide-react'
import { JsonLd } from '@/components/seo/json-ld'
import { languageAlternates } from '@/lib/i18n/config'
import { getLocalizedCategoryLabel } from '@/lib/categories'
import { getPublicSupplier } from '@/lib/suppliers/directory'
import { createServiceClient } from '@/lib/supabase/service'
import { fetchRecentProfileDeals } from '@/lib/profiles/deal-aggregates'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const profile = await getPublicSupplier(id)
  if (!profile) {
    return { title: 'Supplier Not Found | Mercato' }
  }

  const displayName = profile.company_name || profile.full_name || profile.contact_name || 'Supplier'
  const desc = profile.bio || `Supplier profile for ${displayName} on Mercato.`

  return {
    title: `${displayName} | Mercato Suppliers`,
    description: desc,
    openGraph: {
      title: `${displayName} | Mercato`,
      description: desc,
      type: 'website',
    },
    alternates: {
      canonical: `/suppliers/${id}`,
      languages: languageAlternates(`/suppliers/${id}`),
    },
  }
}

export default async function SupplierDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const serviceSupabase = createServiceClient()
  const m = await getServerDictionary()
  const locale = await getServerLocale()

  const company = await getPublicSupplier(id)
  if (!company) notFound()

  const history = await fetchRecentProfileDeals(serviceSupabase, 'supplier_id', id, 5)
  const categories = company.categories ?? []
  const displayName =
    company.company_name ||
    company.full_name ||
    company.contact_name ||
    tr(m, 'supplierDetail.fallbackSupplier')

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://mercato.app',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Suppliers',
        item: 'https://mercato.app/suppliers',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: displayName,
        item: `https://mercato.app/suppliers/${id}`,
      },
    ],
  }

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <ProfilePage
        kind="suppliers"
        row={company}
        name={displayName}
        messages={m}
        action={
          <Link href={`/create-deal?supplierId=${id}`} className="market-action">
            {m.supplierDetail.createDeal}
            <ArrowRight size={17} aria-hidden />
          </Link>
        }
        metrics={[
          [m.supplierDetail.statDeals, history.count],
          [
            m.supplierDetail.statCategories,
            categories.length ? (
              <span className="flex flex-wrap gap-1.5">
                {categories.map((category) => (
                  <span
                    key={category}
                    className="rounded-full bg-background px-3 py-1 text-sm font-medium tracking-normal"
                  >
                    {getLocalizedCategoryLabel(category, m)}
                  </span>
                ))}
              </span>
            ) : (
              '—'
            ),
          ],
        ]}
      >
        <ProfileDeals
          messages={m}
          locale={locale}
          deals={history.deals}
          count={history.count}
          title={m.supplierDetail.recentDealsTitle}
          description={m.supplierDetail.recentDealsDescription}
          empty={m.supplierDetail.noDealsYet}
        />
      </ProfilePage>
    </>
  )
}
