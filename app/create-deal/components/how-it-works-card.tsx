'use client'

import { PackageCheck, Store, CalendarCheck, FileText } from 'lucide-react'
import { useI18n } from '@/lib/i18n/provider'

export function HowItWorksCard() {
  const { t } = useI18n()
  const steps = [
    [FileText, 'publish'],
    [Store, 'fund'],
    [PackageCheck, 'deliver'],
    [CalendarCheck, 'installments'],
  ] as const

  return (
    <section className="rounded-2xl bg-mist p-6 dark:bg-muted sm:p-8">
      <h3 className="mb-6 text-xl font-semibold tracking-tight text-pine dark:text-foreground">
        {t('createDeal.howItWorks')}
      </h3>
      <ol>
        {steps.map(([Icon, key]) => (
          <li key={key} className="group flex gap-4">
            <div aria-hidden className="flex flex-col items-center">
              <span className="grid size-9 place-items-center rounded-full bg-background text-primary">
                <Icon size={18} />
              </span>
              <span className="my-1 w-px flex-1 bg-primary/20 group-last:hidden" />
            </div>
            <div className="pb-6 group-last:pb-0">
              <p className="font-medium tracking-tight">{t(`createDeal.${key}`)}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(`createDeal.${key}Hint`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
