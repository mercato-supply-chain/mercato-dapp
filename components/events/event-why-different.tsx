import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils'

const choices = ['whyBank', 'whyInformal', 'whyMercato'] as const

export function EventWhyDifferent() {
  const { messages: { events: { sections: s } } } = useI18n()
  return (
    <section className="market-wrap">
      <div className="rounded-3xl bg-mist p-6 dark:bg-muted sm:p-10 lg:p-12">
        <h2 className="max-w-3xl text-balance text-3xl font-semibold tracking-[-0.045em] text-pine dark:text-foreground sm:text-4xl">
          {s.whyTitle}
        </h2>
        <div className="mt-8 grid gap-7 md:grid-cols-3">
          {choices.map((key) => (
            <div key={key} className="border-t border-primary/20 pt-5">
              <h3 className={cn('text-xl font-semibold tracking-tight', key === 'whyMercato' && 'text-primary')}>{s[key]}</h3>
              <ul className="mt-3 list-disc space-y-2 pl-4 text-pretty leading-relaxed text-muted-foreground marker:text-primary">
                {([1, 2, 3] as const).map((num) => <li key={num}>{s[`${key}Point${num}`]}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
