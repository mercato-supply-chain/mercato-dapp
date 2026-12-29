import { BlogIndexView, type BlogQuery } from '@/components/blog/blog-views'
import { JsonLd } from '@/components/seo/json-ld'
import { getAllBlogPosts } from '@/lib/blog/posts'
import { getBlogLocaleContent } from '@/lib/blog/content'
import { languageAlternates } from '@/lib/i18n/config'
import { getServerLocale } from '@/lib/i18n/server'

const descriptions = {
  en: 'Practical guides to supply chain finance, purchase orders and Mercato for PyMEs, suppliers and investors.',
  es: 'Guías de financiamiento, órdenes de compra y Mercato para PyMEs, proveedores e inversionistas.',
  'pt-BR': 'Guias sobre financiamento, pedidos de compra e Mercato para PMEs, fornecedores e investidores.',
}

export async function generateMetadata() {
  const locale = await getServerLocale()
  const title = { en: 'Mercato Blog', es: 'Blog de Mercato', 'pt-BR': 'Blog da Mercato' }[locale]
  return {
    title,
    description: descriptions[locale],
    openGraph: {
      title,
      description: descriptions[locale],
      url: 'https://mercato.app/blog',
      type: 'website',
    },
    alternates: {
      canonical: '/blog',
      languages: languageAlternates('/blog'),
    },
  }
}

export default async function BlogPage({ searchParams }: { searchParams: Promise<BlogQuery> }) {
  const locale = await getServerLocale()
  const posts = getAllBlogPosts()

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Mercato Blog',
    description: descriptions[locale],
    url: 'https://mercato.app/blog',
    publisher: { '@type': 'Organization', name: 'Mercato' },
    blogPost: posts.map((post) => {
      const content = getBlogLocaleContent(post, locale)
      return {
        '@type': 'BlogPosting',
        headline: content.title,
        description: content.description,
        datePublished: post.publishedAt,
        url: `https://mercato.app/blog/${post.slug}`,
      }
    }),
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://mercato.app' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://mercato.app/blog' },
    ],
  }

  return (
    <>
      <JsonLd data={blogSchema} />
      <JsonLd data={breadcrumbSchema} />
      <BlogIndexView query={await searchParams} />
    </>
  )
}
