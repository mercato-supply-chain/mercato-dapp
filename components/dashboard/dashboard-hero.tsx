import Link from 'next/link'
import type { DashboardViewModel } from '@/lib/dashboard/build-view-model'

type DashboardHeroProps = Pick<DashboardViewModel, 'welcome' | 'tagline' | 'primaryAction'> & {
  companyLine?: string | null
}

export function DashboardHero({ welcome, tagline, companyLine, primaryAction }: DashboardHeroProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-5">
      <div className="min-w-0 flex-[1_1_24rem] [overflow-wrap:anywhere]">
        <h1 className="market-heading">{welcome}</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          {companyLine && <span className="block font-medium text-foreground sm:mr-3 sm:inline sm:border-r sm:pr-3">{companyLine}</span>}
          {tagline}
        </p>
      </div>
      {primaryAction && (
        <Link className="market-action" href={primaryAction.href}>
          <primaryAction.icon size={18} aria-hidden />
          {primaryAction.label}
        </Link>
      )}
    </header>
  )
}
