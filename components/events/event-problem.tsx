import { useI18n } from '@/lib/i18n/provider'

export function EventProblem() {
  const { messages: { events: { sections: s } } } = useI18n()
  return (
    <section className="bg-pine py-12 text-white sm:py-16">
      <div className="market-wrap grid items-center gap-6 lg:grid-cols-[1.04fr_1fr] lg:gap-14">
        <h2 className="max-w-xl text-balance text-3xl font-semibold leading-tight tracking-[-0.045em] sm:text-4xl">{s.problemTitle}</h2>
        <p className="max-w-2xl text-pretty leading-relaxed text-white/85 sm:text-lg">{s.problemBody}</p>
      </div>
    </section>
  )
}
