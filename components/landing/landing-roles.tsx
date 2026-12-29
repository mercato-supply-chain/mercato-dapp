import Link from 'next/link'
import { ArrowUpRight, Package, ShoppingBasket, TrendingUp } from 'lucide-react'
import { getNavAuth } from '@/lib/navigation/nav-auth-server'
import { getServerDictionary, tr } from '@/lib/i18n/server'
import { LANDING_SECTION_IDS } from '@/lib/navigation/landing-nav'

const ROLES = [
  { id: 'sme', icon: ShoppingBasket, href: '/auth/sign-up' },
  { id: 'investor', icon: TrendingUp, href: '/deals' },
  { id: 'supplier', icon: Package, href: '/auth/sign-up' },
] as const

export async function LandingRoles() {
  const [messages, { user, profile }] = await Promise.all([getServerDictionary(), getNavAuth()])
  const t = (key: string) => tr(messages, `landing.roles.${key}`)

  return (
    <section
      id={LANDING_SECTION_IDS.roles}
      aria-labelledby="landing-roles-title"
      className="landing-section-anchor bg-background py-14 md:py-20"
    >
      <div className="market-wrap">
        <h2
          id="landing-roles-title"
          className="market-heading mb-8 md:mb-12"
        >
          {t('heading')}
        </h2>

        <ul className="divide-y divide-border border-y border-border">
          {ROLES.map(({ id, icon: Icon, href }) => {
            const accountLink = user && id !== 'investor'
            const createOrder = id === 'sme' && profile?.user_type === 'pyme'
            return (
              <li
                key={id}
                className="grid grid-cols-[3rem_minmax(0,1fr)] gap-3 py-6 sm:gap-x-5 lg:grid-cols-[3rem_minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,0.7fr)] md:items-center md:py-8"
              >
                <span className="grid size-11 place-items-center rounded-lg bg-brand-pale text-brand-dark dark:bg-brand-mid/25 dark:text-brand-light">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="self-center text-xl font-semibold tracking-tight lg:text-2xl">
                  {t(`${id}.label`)}
                </h3>
                <p className="max-w-[46ch] text-pretty text-base leading-relaxed text-muted-foreground col-start-2 lg:col-auto">
                  {t(`${id}.body`)}
                </p>
                <Link
                  href={accountLink ? (createOrder ? '/create-deal' : '/dashboard') : href}
                  className="inline-flex min-h-11 w-fit items-center gap-2 rounded-sm text-sm font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-current focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring col-start-2 lg:col-auto lg:justify-self-end"
                >
                  {accountLink ? (createOrder ? messages.nav.createDeal : messages.nav.dashboard) : t(`${id}.cta`)}
                  <ArrowUpRight className="size-4 shrink-0" aria-hidden />
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
