import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { BlogEndCta } from './blog-end-cta'
import { BlogArticleBody } from './blog-article-body'
import { BlogBreadcrumbs, BlogLayout } from './blog-layout'
import { BlogPostCard, GuideDate, GuideMeta, summarize } from './blog-post-card'
import { GuideCover } from './guide-cover'
import { BlogIndexExplorer, type BlogExplorerCopy } from './blog-index-explorer'
import { getAllBlogPosts } from '@/lib/blog/posts'
import { getBlogLocaleContent } from '@/lib/blog/content'
import { getServerLocale } from '@/lib/i18n/server'

const COPY = {
  en: {
    title: 'Mercato Blog', home: 'Home', continueReading: 'Continue reading',
    subtitle: 'Practical guides to buying, supplying and financing inventory.',
    howItWorks: 'How Mercato works', openVault: 'Open Mercato vault',
    contents: 'In this guide', faq: 'Frequently asked questions', top: 'Back to top',
    explorer: {
      tabs: { all: 'All', pyme: 'PyMEs', supplier: 'Suppliers', investor: 'Investors' },
      search: 'Search guides', clear: 'Clear filters', empty: 'No guides match your search.',
      filter: 'Filter by audience', articles: 'Guides',
    } satisfies BlogExplorerCopy,
  },
  es: {
    title: 'Blog de Mercato', home: 'Inicio', continueReading: 'Sigue leyendo',
    subtitle: 'Guías prácticas para comprar, vender y financiar inventario.',
    howItWorks: 'Cómo funciona Mercato', openVault: 'Abrir vault de Mercato',
    contents: 'En esta guía', faq: 'Preguntas frecuentes', top: 'Volver al inicio',
    explorer: {
      tabs: { all: 'Todas', pyme: 'PyMEs', supplier: 'Proveedores', investor: 'Inversionistas' },
      search: 'Buscar guías', clear: 'Borrar filtros', empty: 'No hay guías para esta búsqueda.',
      filter: 'Filtrar por público', articles: 'Guías',
    } satisfies BlogExplorerCopy,
  },
  'pt-BR': {
    title: 'Blog da Mercato', home: 'Início', continueReading: 'Continue lendo',
    subtitle: 'Guias práticos sobre compra, venda e financiamento de estoque.',
    howItWorks: 'Como a Mercato funciona', openVault: 'Abrir vault da Mercato',
    contents: 'Neste guia', faq: 'Perguntas frequentes', top: 'Voltar ao início',
    explorer: {
      tabs: { all: 'Todos', pyme: 'PMEs', supplier: 'Fornecedores', investor: 'Investidores' },
      search: 'Buscar guias', clear: 'Limpar filtros', empty: 'Nenhum guia corresponde à sua busca.',
      filter: 'Filtrar por público', articles: 'Guias',
    } satisfies BlogExplorerCopy,
  },
}

export type BlogQuery = Record<string, string | string[] | undefined>

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export async function BlogIndexView({ query }: { query: BlogQuery }) {
  const locale = await getServerLocale()
  const copy = COPY[locale]
  const posts = getAllBlogPosts().map((post) => summarize(post, locale))
  return (
    <BlogLayout>
      <main id="main" tabIndex={-1} className="market-wrap finance-workspace pb-16 pt-7 sm:pt-10">
        <BlogBreadcrumbs items={[{ label: copy.home, href: '/' }, { label: copy.title }]} />
        <header className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <div>
            <h1 className="market-heading">{copy.title}</h1>
            <p className="mt-3 text-pretty leading-relaxed text-muted-foreground sm:text-lg">{copy.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-primary max-sm:gap-x-4 max-sm:text-xs">
            <Link href="/how-it-works" className="inline-flex items-center gap-1 hover:underline">{copy.howItWorks}<ArrowUpRight size={16} aria-hidden /></Link>
            <Link href="/dashboard/vault" className="inline-flex items-center gap-1 hover:underline">{copy.openVault}<ArrowUpRight size={16} aria-hidden /></Link>
          </div>
        </header>
        <BlogIndexExplorer posts={posts} locale={locale} copy={copy.explorer}
          initialAudience={first(query.audience)} initialQuery={first(query.q)} />
        <BlogEndCta audience="all" />
      </main>
    </BlogLayout>
  )
}

export async function BlogPostView({ slug, query }: { slug: string; query: BlogQuery }) {
  const locale = await getServerLocale()
  const posts = getAllBlogPosts()
  const post = posts.find((item) => item.slug === slug)
  if (!post) return null

  const content = getBlogLocaleContent(post, locale)
  const copy = COPY[locale]
  const summary = summarize(post, locale)
  const related = posts.filter((item) => item.slug !== slug)
    .sort((a, b) => Number(b.audience === post.audience) - Number(a.audience === post.audience))
    .slice(0, 2)
  const params = new URLSearchParams()
  for (const key of ['audience', 'q']) {
    const value = first(query[key])
    if (value) params.set(key, value)
  }
  const suffix = params.size ? `?${params}` : ''
  const lang = locale === 'es' ? 'es' : 'en'

  return (
    <BlogLayout>
      <main id="main" tabIndex={-1} data-reading-page className="market-wrap finance-workspace pb-16 pt-7 sm:pt-10">
        <BlogBreadcrumbs items={[
          { label: copy.home, href: '/' },
          { label: 'Blog', href: `/blog${suffix}` },
          { label: content.title },
        ]} />
        <article>
          <header className="mb-9 grid items-center gap-7 border-b pb-9 lg:mb-12 lg:grid-cols-[1.25fr_1fr] lg:gap-14 lg:pb-12">
            <div className="min-w-0">
              <GuideMeta post={summary} locale={locale} />
              <h1 lang={lang} className="market-heading mt-4">{content.title}</h1>
              <p lang={lang} className="mt-5 text-pretty leading-relaxed text-muted-foreground sm:text-lg">{content.excerpt}</p>
              <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Mercato</span>
                <span aria-hidden>·</span><GuideDate post={summary} locale={locale} />
              </div>
            </div>
            <GuideCover slug={post.slug} className="max-lg:max-w-2xl" />
          </header>
          <BlogArticleBody sections={content.sections} lang={lang} copy={{ contents: copy.contents, faq: copy.faq, top: copy.top }} />
        </article>
        <BlogEndCta audience={post.audience} />
        {related.length > 0 && (
          <section className="mt-14">
            <h2 className="workspace-heading mb-6">{copy.continueReading}</h2>
            <div className="grid gap-9 sm:grid-cols-2">
              {related.map((item) => (
                <BlogPostCard key={item.slug} post={summarize(item, locale)} locale={locale} suffix={suffix} />
              ))}
            </div>
          </section>
        )}
      </main>
    </BlogLayout>
  )
}
