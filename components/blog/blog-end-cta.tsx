'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useI18n } from '@/lib/i18n/provider'
import type { BlogAudience } from '@/lib/blog/types'

type CtaLink = { href: string; labelKey: string }

type CtaConfig = {
  titleKey: string
  descriptionKey: string
  primary: CtaLink
  secondary: CtaLink[]
}

const CTA_BY_AUDIENCE: Record<BlogAudience, CtaConfig> = {
  investor: {
    titleKey: 'landing.blogEndCta.title',
    descriptionKey: 'landing.blogEndCta.description',
    primary: { href: '/dashboard/vault', labelKey: 'landing.blogEndCta.primaryCta' },
    secondary: [
      { href: '/auth/sign-up', labelKey: 'landing.blogEndCta.secondaryCta' },
      { href: '/deals', labelKey: 'landing.blogEndCta.tertiaryCta' },
    ],
  },
  pyme: {
    titleKey: 'landing.blogEndCta.pyme.title',
    descriptionKey: 'landing.blogEndCta.pyme.description',
    primary: { href: '/create-deal', labelKey: 'landing.blogEndCta.pyme.primaryCta' },
    secondary: [{ href: '/deals', labelKey: 'landing.blogEndCta.pyme.secondaryCta' }],
  },
  supplier: {
    titleKey: 'landing.blogEndCta.supplier.title',
    descriptionKey: 'landing.blogEndCta.supplier.description',
    primary: {
      href: '/dashboard/supplier-profile',
      labelKey: 'landing.blogEndCta.supplier.primaryCta',
    },
    secondary: [{ href: '/suppliers', labelKey: 'landing.blogEndCta.supplier.secondaryCta' }],
  },
  all: {
    titleKey: 'landing.blogEndCta.all.title',
    descriptionKey: 'landing.blogEndCta.all.description',
    primary: { href: '/auth/sign-up', labelKey: 'landing.blogEndCta.all.primaryCta' },
    secondary: [
      { href: '/create-deal', labelKey: 'landing.blogEndCta.pyme.primaryCta' },
      { href: '/dashboard/supplier-profile', labelKey: 'landing.blogEndCta.supplier.primaryCta' },
      { href: '/dashboard/vault', labelKey: 'landing.blogEndCta.primaryCta' },
    ],
  },
}

export function BlogEndCta({ audience = 'all' }: { audience?: BlogAudience }) {
  const { t } = useI18n()
  const config = CTA_BY_AUDIENCE[audience]

  return (
    <section aria-labelledby="blog-end-cta-heading" className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-mist p-6 dark:bg-muted sm:p-10">
      <div className="min-w-0 flex-[1_1_26rem]">
        <h2 id="blog-end-cta-heading" className="workspace-heading text-balance sm:text-3xl">{t(config.titleKey)}</h2>
        <p className="mt-3 max-w-xl text-pretty leading-relaxed text-muted-foreground">{t(config.descriptionKey)}</p>
      </div>
      <div className="flex flex-col items-start gap-4 lg:items-end">
        <Link href={config.primary.href} className="market-action">{t(config.primary.labelKey)}<ArrowRight size={16} aria-hidden /></Link>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-primary">
          {config.secondary.map((link) => <Link key={link.href} href={link.href} className="hover:underline">{t(link.labelKey)}</Link>)}
        </div>
      </div>
    </section>
  )
}
