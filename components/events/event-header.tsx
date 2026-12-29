import Link from 'next/link'
import { MercatoWordmark } from '@/components/mercato-logo'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeToggle } from '@/components/theme-toggle'
import { useI18n } from '@/lib/i18n/provider'

export function EventHeader() {
  const { t } = useI18n()
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-md">
      <div className="market-wrap flex h-16 items-center justify-between gap-2">
        <Link href="/"><MercatoWordmark /></Link>
        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <ThemeToggle />
          <a href="#event-discovery-form" className="ml-4 hidden rounded-full bg-evergreen px-5 py-2.5 text-sm font-medium text-white hover:bg-pine sm:inline-flex">
            {t('events.common.scrollToForm')}
          </a>
        </div>
      </div>
    </header>
  )
}
