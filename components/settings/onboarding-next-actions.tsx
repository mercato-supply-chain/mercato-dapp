'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { OnboardingUserType } from '@/lib/profile/onboarding'
import { useI18n } from '@/lib/i18n/provider'

const PRIMARY_HREF_BY_ROLE: Record<OnboardingUserType, string> = {
  investor: '/deals',
  pyme: '/create-deal',
  supplier: '/dashboard/supplier-profile',
}

const DASHBOARD_HREF = '/dashboard'

type OnboardingNextActionsProps = {
  userType: OnboardingUserType
}

export function OnboardingNextActions({ userType }: OnboardingNextActionsProps) {
  const { t } = useI18n()

  return (
    <section className="space-y-4" aria-labelledby="onboarding-next-actions-heading">
      <div className="space-y-1">
        <h3 id="onboarding-next-actions-heading" className="text-base font-semibold">
          {t('settings.onboarding.nextActions.heading')}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t(`settings.onboarding.nextActions.description.${userType}` as 'settings.onboarding.nextActions.description.pyme')}
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button className="h-auto min-h-12 w-full whitespace-normal px-6 sm:w-auto" size="lg" asChild>
          <Link href={PRIMARY_HREF_BY_ROLE[userType]}>
            {t(`settings.onboarding.nextActions.primary.${userType}` as 'settings.onboarding.nextActions.primary.pyme')}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
          </Link>
        </Button>
        <Button variant="outline" className="h-auto min-h-12 w-full whitespace-normal px-6 sm:w-auto" size="lg" asChild>
          <Link href={DASHBOARD_HREF}>{t('settings.onboarding.nextActions.dashboard')}</Link>
        </Button>
      </div>
    </section>
  )
}
