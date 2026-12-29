import { HowItWorksView } from './how-it-works-view'
import { JsonLd } from '@/components/seo/json-ld'
import { languageAlternates } from '@/lib/i18n/config'
import { getServerDictionary, tr } from '@/lib/i18n/server'
import { PLATFORM_FEE_PERCENT } from '@/lib/deals/fees'

export async function generateMetadata() {
  const messages = await getServerDictionary()
  return {
    title: messages.howItWorks.title,
    description: messages.landing.hero.description,
    alternates: {
      canonical: '/how-it-works',
      languages: languageAlternates('/how-it-works'),
    },
  }
}

export default async function HowItWorksPage() {
  const messages = await getServerDictionary()
  const steps = (['order', 'fund', 'produce', 'complete'] as const).map((step) => ({
    name: messages.landing.flow[step].short,
    text: tr(messages, `landing.flow.${step}.body`, { fee: PLATFORM_FEE_PERCENT }),
  }))
  const url = 'https://mercato.app/how-it-works'

  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Mercato', item: 'https://mercato.app' },
          { '@type': 'ListItem', position: 2, name: messages.howItWorks.title, item: url },
        ],
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: messages.howItWorks.title,
        step: steps.map((step, index) => ({ '@type': 'HowToStep', position: index + 1, url, ...step })),
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: Object.values(messages.landing.faq.items).map(({ q, a }) => ({
          '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      }} />
      <HowItWorksView messages={messages} steps={steps} />
    </>
  )
}
