import { Package, Store, TrendingUp } from 'lucide-react'
import { useI18n } from '@/lib/i18n/provider'

const audiences = [
  { key: 'audiencePyme', icon: Package },
  { key: 'audienceSupplier', icon: Store },
  { key: 'audienceInvestor', icon: TrendingUp },
] as const

export function EventAudiences() {
  const { messages: { events: { sections: s } } } = useI18n()
  return (
    <section className="market-wrap grid items-start gap-7 py-14 sm:py-20 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
      <h2 className="market-heading">{s.audiencesTitle}</h2>
      <div className="divide-y">
        {audiences.map(({ key, icon: Icon }) => (
          <div key={key} className="flex gap-5 py-6 first:pt-0 last:pb-0">
            <Icon className="mt-1 size-6 shrink-0 text-primary" aria-hidden />
            <div>
              <h3 className="text-xl font-semibold tracking-tight">{s[`${key}Title`]}</h3>
              <p className="mt-1.5 text-pretty leading-relaxed text-muted-foreground">{s[`${key}Body`]}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
