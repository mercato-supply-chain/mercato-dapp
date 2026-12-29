import { DirectoryPage } from '@/components/directory/directory-page'
import { JsonLd } from '@/components/seo/json-ld'
import { languageAlternates } from '@/lib/i18n/config'
import { SuppliersData } from './suppliers-data'

export async function generateMetadata() {
  return {
    title: 'Supplier Directory | Mercato Supply Chain Finance',
    description:
      'Compare suppliers, business categories and purchase order history on Mercato.',
    alternates: {
      canonical: '/suppliers',
      languages: languageAlternates('/suppliers'),
    },
  }
}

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
  ],
}

export default function SuppliersPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <DirectoryPage kind="suppliers">
        <SuppliersData />
      </DirectoryPage>
    </>
  )
}
