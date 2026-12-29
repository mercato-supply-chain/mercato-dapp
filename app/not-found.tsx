'use client'

import Link from 'next/link'
import { BlogLayout } from '@/components/blog/blog-layout'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/provider'

export default function NotFound() {
  const { t } = useI18n()

  return (
    <BlogLayout>
      <main
        id="main"
        tabIndex={-1}
        className="market-wrap flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center py-12 text-center"
      >
        <p className="text-[clamp(6rem,16vw,12rem)] font-semibold tabular-nums leading-none tracking-[-0.09em] text-primary">
          404
        </p>
        <h1 className="market-heading mt-6">{t('notFound.title')}</h1>
        <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">
          {t('notFound.description')}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/">
              {t('notFound.backHome')}
              <ArrowRight />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/deals">{t('notFound.browseDeals')}</Link>
          </Button>
        </div>
      </main>
    </BlogLayout>
  )
}
