'use client'

import { localizedUserType } from '@/components/navigation/user-avatar'
import { visibleAccountEmail } from '@/lib/profile/account-email'
import { useI18n } from '@/lib/i18n/provider'

type SettingsAccountCardProps = {
  email: string
  userType: string
  displayName: string
  companyName: string
}

export function SettingsAccountCard({ email, userType, displayName, companyName }: SettingsAccountCardProps) {
  const { t, messages: { settings: s } } = useI18n()
  const shownEmail = visibleAccountEmail(email)

  return (
    <section className="rounded-2xl bg-mist p-5 [overflow-wrap:anywhere] dark:bg-muted sm:p-6">
      <div className="border-b pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-pine dark:text-foreground">{displayName}</h2>
        {companyName && <p className="mt-1 text-sm text-muted-foreground">{companyName}</p>}
      </div>
      <dl className="mt-4 space-y-4 text-sm">
        <div>
          <dt className="text-muted-foreground">{shownEmail ? s.accountEmail : s.embeddedSignInLabel}</dt>
          <dd className="mt-1 font-medium">
            {shownEmail ?? s.embeddedSignIn}
            <span className="mt-1 block text-xs font-normal text-muted-foreground">
              {shownEmail ? s.emailLockedHint : s.embeddedSignInHint}
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{s.userTypeLabel}</dt>
          <dd className="mt-1.5">
            <span className="inline-block rounded-full bg-background px-3 py-1 font-medium text-primary">{localizedUserType(userType, t)}</span>
            <span className="mt-2 block text-xs text-muted-foreground">{s.userTypeLockedHint}</span>
          </dd>
        </div>
      </dl>
    </section>
  )
}
