import { DirectoryPage } from '@/components/directory/directory-page'
import { languageAlternates } from '@/lib/i18n/config'
import { getServerDictionary } from '@/lib/i18n/server'
import { PymesData } from './pymes-data'

export async function generateMetadata() {
  const { pymesPage } = await getServerDictionary()
  return {
    title: pymesPage.title,
    description: pymesPage.subtitle,
    alternates: { canonical: '/pymes', languages: languageAlternates('/pymes') },
  }
}

export default function PymesPage() {
  return (
    <DirectoryPage kind="pymes">
      <PymesData />
    </DirectoryPage>
  )
}
