import { useI18n } from '@/lib/i18n/provider'

const steps = ['howStep1', 'howStep2', 'howStep3', 'howStep4'] as const

export function EventHowItWorks() {
  const { messages: { events: { sections: s } } } = useI18n()
  return (
    <section className="market-wrap py-14 sm:py-20">
      <h2 className="market-heading max-w-3xl">{s.howTitle}</h2>
      <ol className="mt-9 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((key, index) => (
          <li key={key} className="grid grid-cols-[auto_1fr] gap-x-4 sm:block">
            <div className="row-span-2 mb-0 flex items-start gap-5 sm:mb-5 sm:items-center sm:after:h-px sm:after:flex-1 sm:after:bg-border">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mist font-semibold text-primary dark:bg-primary/10">{index + 1}</span>
            </div>
            <h3 className="text-xl font-semibold leading-snug tracking-tight">{s[`${key}Title`]}</h3>
            <p className="mt-2 text-pretty leading-relaxed text-muted-foreground">{s[`${key}Body`]}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
