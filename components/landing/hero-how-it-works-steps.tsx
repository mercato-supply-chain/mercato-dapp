import Link from 'next/link'
import { ArrowUpRight, ClipboardList, HandCoins, Truck, CalendarCheck2 } from 'lucide-react'
import { getServerDictionary, tr } from '@/lib/i18n/server'

const STEPS = [
  ['order', ClipboardList],
  ['fund', HandCoins],
  ['produce', Truck],
  ['complete', CalendarCheck2],
] as const

export async function HeroHowItWorksSteps() {
  const messages = await getServerDictionary()
  return (
    <div className="market-wrap py-14 md:py-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="landing-flow-title" className="market-heading">{messages.nav.howItWorks}</h2>
        <Link href="/how-it-works" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-evergreen underline-offset-4 hover:underline dark:text-white">
          {messages.landing.faq.walkthroughCta}<ArrowUpRight size={17} aria-hidden />
        </Link>
      </div>
      <ol className="mt-8 grid gap-7 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4">
        {STEPS.map(([step, Icon]) => (
          <li key={step} className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 sm:block">
            <div className="row-span-2 flex items-start gap-7 text-evergreen dark:text-brand-light sm:mb-5 sm:items-center">
              <Icon className="size-8" strokeWidth={1.6} aria-hidden />
              <span aria-hidden className="hidden h-px flex-1 border-t border-dashed border-evergreen/30 dark:border-white/25 sm:block" />
            </div>
            <h3 className="text-xl font-semibold tracking-tight">{tr(messages, `landing.flow.${step}.short`)}</h3>
            <p className="leading-relaxed text-muted-foreground sm:mt-2">{tr(messages, `landing.flow.${step}.summary`)}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
