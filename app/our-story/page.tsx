import { OurStoryView } from '@/components/our-story/our-story-view'
import { JsonLd } from '@/components/seo/json-ld'
import { getServerDictionary } from '@/lib/i18n/server'
import { languageAlternates } from '@/lib/i18n/config'

export async function generateMetadata() {
  return {
    title: 'Our Story | Mercato Supply Chain Finance',
    description:
      'Discover why Mercato was built: closing the supply chain financing gap for SMEs in Latin America through blockchain-secured escrow.',
    openGraph: {
      title: 'Our Story | Mercato',
      description: 'Closing the supply chain financing gap for SMEs in Latin America.',
      url: 'https://mercato.app/our-story',
      type: 'article',
    },
    alternates: {
      canonical: '/our-story',
      languages: languageAlternates('/our-story'),
    },
  }
}

const articleSchema = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: 'Our Story — Why Mercato Was Built',
  datePublished: '2025-01-01',
  dateModified: new Date().toISOString().split('T')[0],
  author: { '@type': 'Organization', name: 'Mercato' },
  publisher: { '@type': 'Organization', name: 'Mercato' },
}

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://mercato.app' },
    { '@type': 'ListItem', position: 2, name: 'Our Story', item: 'https://mercato.app/our-story' },
  ],
}

export default async function OurStoryPage() {
  const { ourStory } = await getServerDictionary()
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: ourStory.faq.items.map(({ question, answer }) => ({
      '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  }
  return (
    <>
      <JsonLd data={articleSchema} />
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />
      <OurStoryView />
    </>
  )
}
