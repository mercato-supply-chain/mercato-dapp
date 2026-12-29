import Link from 'next/link'
import { Navigation } from '@/components/navigation'
import { LandingEstimate } from '@/components/landing/landing-estimate'
import { LandingFooter } from '@/components/landing/landing-footer'
import { LandingRoles } from '@/components/landing/landing-roles'
import { LandingFaq } from '@/components/landing/landing-faq'
import type { Messages } from '@/lib/i18n/dictionaries'

type GuideProps = {
  messages: Messages
  steps: { name: string; text: string }[]
}

export function HowItWorksView({ messages, steps }: GuideProps) {
  const { howItWorks, landing, nav } = messages
  return (
    <>
      <Navigation />
      <main id="main" tabIndex={-1}>
        <section className="bg-mist dark:bg-muted/40">
          <div className="market-wrap grid gap-10 py-14 lg:grid-cols-[2fr_3fr] lg:gap-20 lg:py-24">
            <div>
              <h1 className="market-heading">{howItWorks.title}</h1>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
                {landing.hero.description}
              </p>
              <Link className="market-action mt-7" href="/deals">{landing.hero.secondaryCta}</Link>
            </div>
            <ol className="space-y-9">
              {steps.map(({ name, text }, index) => (
                <li key={name} className="flex gap-4 sm:gap-6">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-evergreen font-semibold text-white" aria-hidden>{index + 1}</span>
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight">{name}</h2>
                    <p className="mt-2 max-w-prose leading-relaxed text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <LandingRoles />
        <LandingEstimate />
        <section className="market-wrap py-14">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
            <h2 className="market-heading">{landing.page.partnersEyebrow}</h2>
            <Link href="/dashboard/ramp" className="font-medium underline underline-offset-4">{howItWorks.addFunds}</Link>
          </div>
          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-label={nav.builtWith}>
            {howItWorks.techStack.map(({ label, sub }) => (
              <div key={label}>
                <dt className="font-semibold">{label}</dt>
                <dd className="mt-1 text-muted-foreground">{sub}</dd>
              </div>
            ))}
          </dl>
        </section>
        <LandingFaq />
      </main>
      <LandingFooter />
    </>
  )
}
