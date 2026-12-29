'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Check, Package, Plus, Store, TrendingUp } from 'lucide-react'
import { BlogBreadcrumbs, BlogLayout } from '@/components/blog/blog-layout'
import { useI18n } from '@/lib/i18n/provider'

const roles = [
  { key: 'smb', Icon: Store, href: '/pymes' },
  { key: 'supplier', Icon: Package, href: '/suppliers' },
  { key: 'investor', Icon: TrendingUp, href: '/investors' },
] as const

export function OurStoryView() {
  const {
    messages: { ourStory: story },
  } = useI18n()
  const { hero, mission, flow, trust, faq, cta } = story
  return (
    <BlogLayout>
      <main id="main" tabIndex={-1} className="finance-workspace">
        <div className="market-wrap pb-14 pt-8 lg:pb-24">
          <BlogBreadcrumbs items={[{ label: 'Mercato', href: '/' }, { label: hero.eyebrow }]} />
          <header className="grid items-center gap-8 lg:grid-cols-[.92fr_1.08fr] lg:gap-14">
            <div>
              <h1 className="text-balance text-[clamp(2.75rem,5.4vw,5rem)] font-semibold leading-[1.02] tracking-[-0.06em] text-pine dark:text-foreground">
                {hero.title}
              </h1>
              <p className="mt-5 max-w-md text-xl leading-relaxed text-muted-foreground">
                {hero.subtitle}
              </p>
              <div className="mt-7 flex flex-wrap gap-2 text-sm font-medium text-primary">
                {[hero.pill1, hero.pill2, hero.pill3].map((label) => (
                  <span key={label} className="rounded-full bg-mist px-3 py-1.5 dark:bg-muted">
                    {label}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative aspect-[3/2] overflow-hidden rounded-3xl lg:aspect-[5/4]">
              <Image
                src="/hero-photo.png"
                alt=""
                fill
                priority
                sizes="(min-width: 1024px) 600px, 94vw"
                className="object-cover"
              />
            </div>
          </header>
          <section className="my-12 grid items-start gap-7 border-y py-10 md:my-20 md:grid-cols-[1fr_2fr] md:gap-16 md:py-16">
            <div>
              <h2 className="text-sm text-muted-foreground">{mission.statLabel}</h2>
              <p className="mt-2 max-w-xs text-lg font-medium tracking-tight">{mission.statValue}</p>
            </div>
            <blockquote className="text-balance text-2xl font-medium leading-snug tracking-[-0.035em] text-pine dark:text-foreground md:text-3xl lg:text-4xl lg:leading-tight">
              “{mission.quote}”
            </blockquote>
          </section>
          <div className="grid gap-8 md:grid-cols-2 md:gap-16">
            {[story.what, story.why].map((section) => (
              <section key={section.title}>
                <h2 className="workspace-heading">{section.title}</h2>
                <p className="mt-3 leading-7 text-muted-foreground">{section.body}</p>
              </section>
            ))}
          </div>
        </div>

        <section className="bg-mist py-14 dark:bg-muted/50 lg:py-20">
          <div className="market-wrap">
            <h2 className="market-heading">{story.roles.title}</h2>
            <p className="mt-3 text-muted-foreground">{story.roles.subtitle}</p>
            <div className="mt-9 grid gap-8 md:grid-cols-3 md:gap-12">
              {roles.map(({ key, Icon, href }) => (
                <Link key={key} href={href} className="group border-t border-primary/20 pt-6">
                  <Icon className="size-7 text-primary" aria-hidden />
                  <h3 className="mt-4 flex items-center gap-2 text-xl font-semibold tracking-tight group-hover:underline">
                    {story.roles[key].label}
                    <ArrowRight className="size-4 text-primary" aria-hidden />
                  </h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">
                    {story.roles[key].description}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <div className="market-wrap space-y-14 py-14 lg:space-y-24 lg:py-24">
          <section className="grid gap-9 md:grid-cols-2 md:gap-16">
            <div>
              <h2 className="market-heading">{flow.title}</h2>
              <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">{flow.subtitle}</p>
            </div>
            <ol>
              {flow.steps.map((step, index) => (
                <li key={step.title} className="relative flex gap-5 pb-7 last:pb-0">
                  {index < flow.steps.length - 1 && (
                    <span
                      aria-hidden
                      className="absolute bottom-0 left-5 top-10 border-l border-primary/25"
                    />
                  )}
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-medium text-primary-foreground">
                    {index + 1}
                  </span>
                  <div className="pt-1">
                    <h3 className="text-lg font-semibold tracking-tight">{step.title}</h3>
                    <p className="mt-1.5 leading-relaxed text-muted-foreground">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <section className="grid gap-8 rounded-3xl bg-pine p-6 text-white md:grid-cols-2 md:gap-14 md:p-12">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight">{trust.title}</h2>
              <p className="mt-4 leading-7 text-white/80">{trust.body}</p>
            </div>
            <ul className="space-y-4 self-center">
              {trust.points.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <Check className="mt-0.5 size-5 shrink-0 text-emerald-200" />
                  {point}
                </li>
              ))}
            </ul>
          </section>
          <section className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14">
            <h2 className="market-heading">{faq.title}</h2>
            <div className="divide-y border-y">
              {faq.items.map((item) => (
                <details key={item.question} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-medium tracking-tight [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <Plus className="size-5 shrink-0 text-primary group-open:rotate-45" />
                  </summary>
                  <p className="max-w-prose pb-6 leading-7 text-muted-foreground">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
          <section aria-labelledby="story-end-cta-heading" className="mx-auto max-w-2xl text-center">
            <p className="mb-4 font-medium text-primary">{cta.eyebrow}</p>
            <h2 id="story-end-cta-heading" className="market-heading">
              {cta.title}
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">{cta.description}</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
              <Link href="/auth/sign-up" className="market-action">
                {cta.primaryCta}
                <ArrowRight className="size-4" />
              </Link>
              <Link href="/how-it-works" className="py-2 font-medium text-primary hover:underline">
                {cta.secondaryCta}
              </Link>
              <Link href="/deals" className="py-2 font-medium text-primary hover:underline">
                {cta.tertiaryCta}
              </Link>
            </div>
          </section>
        </div>
      </main>
    </BlogLayout>
  )
}
