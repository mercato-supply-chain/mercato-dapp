import Image from 'next/image'
import { ArrowDown, MapPin } from 'lucide-react'
import type { EventConfig } from '@/lib/events/config'
import { useI18n } from '@/lib/i18n/provider'

export function EventHero({ event }: { event: EventConfig }) {
  const { t } = useI18n()
  const namespace = event.titleKey.split('.').slice(0, -1).join('.')
  return (
    <section className="market-wrap grid items-center gap-9 py-10 sm:py-14 lg:grid-cols-[1.04fr_1fr] lg:gap-14 lg:py-16">
      <div>
        <p className="mb-5 flex items-center gap-2 font-medium text-primary">
          <MapPin size={18} aria-hidden />{t(`${namespace}.badge`)}
        </p>
        <h1 className="text-balance text-[clamp(2.5rem,4.8vw,4.5rem)] font-semibold leading-[1.04] tracking-[-0.055em] text-pine dark:text-foreground">
          {t(`${namespace}.heroTitle`)} {t(`${namespace}.heroTitleAccent`)}
        </h1>
        <p className="mt-6 max-w-xl text-pretty leading-relaxed text-muted-foreground sm:text-lg">
          {t(`${namespace}.heroDescription`)}
        </p>
        <a className="market-action mt-7" href="#event-discovery-form">
          {t('events.common.scrollToForm')}<ArrowDown size={17} aria-hidden />
        </a>
        <p className="mt-3 text-sm text-muted-foreground">{t('events.common.formHint')}</p>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl sm:aspect-[16/9] lg:aspect-[1.1]">
        <Image src="/coffee-roastery.webp" alt="" fill priority sizes="(min-width: 1024px) 45vw, 100vw"
          className="object-cover object-[66%_center]" />
      </div>
    </section>
  )
}
