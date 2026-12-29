'use client'

import Link from 'next/link'
import { ArrowRight, Building2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/provider'

type SupplierProfileHeroProps = {
  companiesCount: number
}

export function SupplierProfileHero({ companiesCount }: SupplierProfileHeroProps) {
  const { t } = useI18n()

  return (
    <header className="flex flex-wrap items-center justify-between gap-5">
      <div className="max-w-2xl">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="market-heading">{t('supplierProfile.title')}</h1>
          <span className="inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1 text-sm font-medium text-primary dark:bg-muted">
            <Building2 className="size-4" aria-hidden />
            {t('supplierProfile.statsCompanies', { count: companiesCount })}
          </span>
        </div>
        <p className="mt-3 leading-relaxed text-muted-foreground">{t('supplierProfile.subtitle')}</p>
      </div>
      <Button asChild variant="outline">
        <Link href="/dashboard/deals">
          {t('supplierProfile.viewDeals')}
          <ArrowRight />
        </Link>
      </Button>
    </header>
  )
}
