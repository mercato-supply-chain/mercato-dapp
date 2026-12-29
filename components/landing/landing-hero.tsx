'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, ShieldCheck } from 'lucide-react'
import { useI18n } from '@/lib/i18n/provider'
import { useNavAuth } from '@/components/providers/nav-auth-provider'

export function LandingHero({ orderPreview }: { orderPreview: ReactNode }) {
  const { t, locale } = useI18n()
  const { user, profile } = useNavAuth()
  const showDashboard = user && profile?.user_type !== 'pyme'

  return (
    <section aria-labelledby="landing-hero-title" className="market-wrap grid items-center gap-9 pb-14 pt-10 sm:py-14 lg:grid-cols-[1.04fr_1fr] lg:gap-10 lg:py-16">
      <div className="min-w-0">
        <h1
          id="landing-hero-title"
          className={`font-[580] leading-[1.035] tracking-[-0.055em] text-pine dark:text-white ${
            locale === 'en'
              ? 'text-[clamp(2.3rem,10.6vw,4.5rem)] lg:text-[clamp(3rem,5.35vw,4.5rem)]'
              : 'text-[clamp(2.1rem,9vw,4rem)] lg:text-[clamp(2.75rem,4.6vw,4rem)]'
          }`}
        >
          {t('landing.hero.titleLine1')}<br />
          {t('landing.hero.titleLine2')}
        </h1>
        <p className="mt-6 max-w-[40ch] lg:mr-10 text-pretty text-[1.0625rem] leading-[1.55] text-muted-foreground sm:text-xl">
          {t('landing.hero.description')}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-2 max-[350px]:[&>a]:w-full sm:gap-3">
          <Link href={showDashboard ? '/dashboard' : user ? '/create-deal' : '/auth/sign-up'} className="market-action max-sm:px-4 max-sm:text-sm">
            {t(showDashboard ? 'nav.dashboard' : 'landing.hero.primaryCta')}
            <ArrowUpRight size={18} aria-hidden />
          </Link>
          <Link href="/deals" className="inline-flex min-h-12 items-center justify-center rounded-full border border-pine/30 px-4 py-3 text-sm sm:px-6 sm:text-[15px] font-medium text-pine transition-colors hover:bg-mist dark:border-white/40 dark:text-white dark:hover:bg-muted">
            {t('landing.hero.secondaryCta')}
          </Link>
        </div>
        <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="size-[18px] shrink-0 text-evergreen dark:text-brand-light" aria-hidden />
          {t('landing.hero.badge')}
        </p>
      </div>

      <div className="relative aspect-square w-full sm:aspect-[1.4] lg:aspect-[1.1]">
        <Image
          src="/coffee-roastery.webp"
          alt={t('landing.hero.photoAlt')}
          fill
          preload
          sizes="(min-width: 1280px) 560px, (min-width: 1024px) 46vw, 95vw"
          className="rounded-[1.6rem] object-cover object-top"
        />
        <div className="absolute -bottom-6 left-3 max-w-[calc(100%-2rem)] sm:bottom-8 sm:left-8 lg:-left-10 lg:bottom-6 xl:bottom-10">
          {orderPreview}
        </div>
      </div>
    </section>
  )
}
