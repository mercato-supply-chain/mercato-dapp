import Link from 'next/link'
import { ArrowRight, Clock3 } from 'lucide-react'
import type { BlogPost } from '@/lib/blog/types'
import { getBlogLocaleContent } from '@/lib/blog/content'
import type { Locale } from '@/lib/i18n/config'
import { toIntlLocale } from '@/lib/i18n/format'
import { GuideCover } from './guide-cover'
import { cn } from '@/lib/utils'

const categoryLabels = {
  vault: { en: 'Vault', es: 'Vault', 'pt-BR': 'Vault' },
  guides: { en: 'Investing', es: 'Inversión', 'pt-BR': 'Investimento' },
  platform: { en: 'Mercato', es: 'Mercato', 'pt-BR': 'Mercato' },
}
const audiences = {
  pyme: { en: 'For PyMEs', es: 'Para PyMEs', 'pt-BR': 'Para PMEs' },
  supplier: { en: 'For suppliers', es: 'Para proveedores', 'pt-BR': 'Para fornecedores' },
  investor: { en: 'For investors', es: 'Para inversionistas', 'pt-BR': 'Para investidores' },
  all: { en: 'For everyone', es: 'Para todos', 'pt-BR': 'Para todos' },
}
const read = { en: 'Read guide', es: 'Leer guía', 'pt-BR': 'Ler guia' }
const minutes = { en: 'min read', es: 'min de lectura', 'pt-BR': 'min de leitura' }

// The explorer only needs summaries in the current language.
export function summarize(post: BlogPost, locale: Locale) {
  const { slug, category, audience, publishedAt, readingTimeMinutes, tags } = post
  const { title, excerpt } = getBlogLocaleContent(post, locale)
  return { slug, category, audience, publishedAt, readingTimeMinutes, tags, title, excerpt }
}

export type Summary = ReturnType<typeof summarize>

export function GuideMeta({ post, locale }: { post: Summary; locale: Locale }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
      <span className="font-medium text-primary">{audiences[post.audience][locale]}</span>
      <span className="inline-flex items-center gap-1.5"><Clock3 size={14} aria-hidden />{post.readingTimeMinutes} {minutes[locale]}</span>
      {locale === 'pt-BR' && <span>Em inglês</span>}
    </div>
  )
}

export function GuideDate({ post, locale }: { post: Summary; locale: Locale }) {
  return (
    <time dateTime={post.publishedAt}>
      {new Date(post.publishedAt).toLocaleDateString(toIntlLocale(locale), {
        timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric',
      })}
    </time>
  )
}

export function BlogPostCard({ post, locale, featured = false, suffix = '' }: {
  post: Summary
  locale: Locale
  featured?: boolean
  suffix?: string
}) {
  return (
    <article className={cn('group relative min-w-0', featured ? 'grid items-center gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-12 xl:gap-16' : 'flex flex-col')}>
      <div className="overflow-hidden rounded-2xl">
        <GuideCover slug={post.slug} className="motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.025]" />
      </div>
      <div className={cn('flex flex-1 flex-col items-start', !featured && 'pt-5')}>
        <GuideMeta post={post} locale={locale} />
        <h2 className={cn('mt-3 text-pretty font-semibold tracking-[-0.04em] text-pine transition-colors group-hover:text-primary dark:text-foreground',
          featured ? 'text-3xl leading-[1.1] sm:text-4xl xl:text-[2.65rem]' : 'text-2xl leading-tight')}>
          <Link href={`/blog/${post.slug}${suffix}`} lang={locale === 'es' ? 'es' : 'en'}
            className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring">
            {post.title}
          </Link>
        </h2>
        <p lang={locale === 'es' ? 'es' : 'en'} className={cn('mt-3 text-pretty leading-relaxed text-muted-foreground',
          featured ? 'sm:text-lg' : 'mb-auto')}>{post.excerpt}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <span>{categoryLabels[post.category][locale]}</span><span aria-hidden>·</span><GuideDate post={post} locale={locale} />
        </div>
        <span aria-hidden className={cn('mt-5 inline-flex items-center gap-2 font-medium',
          featured ? 'market-action group-hover:bg-pine' : 'text-sm text-primary')}>
          {read[locale]}<ArrowRight className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
        </span>
      </div>
    </article>
  )
}
