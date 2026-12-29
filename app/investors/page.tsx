import { DirectoryPage } from '@/components/directory/directory-page'
import { JsonLd } from '@/components/seo/json-ld'
import { languageAlternates } from '@/lib/i18n/config'
import { InvestorsData } from './investors-data'

export async function generateMetadata() {
  return {
    title: 'Investor Directory | Mercato Supply Chain Finance',
    description: 'Explore the directory of active investors funding supply chain deals in Latin America on Mercato.',
    alternates: {
      canonical: '/investors',
      languages: languageAlternates('/investors'),
    },
  }
}

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": "https://mercato.app"
    },
    {
      "@type": "ListItem",
      "position": 2,
      "name": "Investors",
      "item": "https://mercato.app/investors"
    }
  ]
}

export default function InvestorsPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <DirectoryPage kind="investors">
        <InvestorsData />
      </DirectoryPage>
    </>
  )
}
