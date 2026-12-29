'use client'

import Link from 'next/link'
import { ChevronRight, PackageCheck, CalendarDays, CircleCheck } from 'lucide-react'
import { formatDecimal } from '@/lib/format'
import { intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import type { LandingHeroDeal } from '@/lib/landing/hero-deal'
import { LANDING_SECTION_IDS } from '@/lib/navigation/landing-nav'

export function HeroDealSheet({ deal }: { deal: LandingHeroDeal }) {
  const { locale, t } = useI18n()
  const isLive = deal.source === 'live'

  return (
    <Link
      href={isLive ? deal.href : `#${LANDING_SECTION_IDS.whyMercato}`}
      className="group block w-[15.5rem] max-w-full rounded-2xl border border-black/5 bg-white p-4 text-pine shadow-[0_10px_36px_rgba(12,49,35,0.16)] outline-offset-4 xl:w-[17rem] xl:p-5"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#dcf5e9] text-evergreen">
          <PackageCheck size={22} strokeWidth={1.8} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-[#577068]">
            {t(isLive ? 'landing.hero.deal.orderLabel' : 'landing.hero.deal.statusSample')}
          </p>
          <p className="truncate font-semibold tracking-tight">
            {isLive ? deal.productName : t('landing.hero.deal.sample.product')}
          </p>
        </div>
        <ChevronRight className="size-4 shrink-0 text-evergreen group-hover:translate-x-0.5" aria-hidden />
      </div>
      <div className="mt-2 flex flex-wrap items-baseline xl:mt-3 gap-x-1.5 border-t border-[#e1e9e5] pt-2 xl:pt-3">
        <span className="break-all text-2xl font-semibold leading-none tracking-[-0.04em]">
          {formatDecimal(deal.invoiceAmount, undefined, intlLocales[locale])}
        </span>
        <span className="text-sm font-medium text-[#577068]">USDC</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
        <span className="flex items-center gap-1.5 rounded-full bg-[#e2f7eb] px-2 py-1 text-evergreen">
          {!isLive && <CircleCheck size={14} aria-hidden />}
          {t(isLive ? 'landing.hero.deal.statusOpen' : 'landing.hero.deal.paid')}
        </span>
        <span className="flex items-center gap-1.5 text-[#52675f]">
          <CalendarDays size={14} aria-hidden />
          {deal.termDays} {t('common.days')}
        </span>
      </div>
    </Link>
  )
}
