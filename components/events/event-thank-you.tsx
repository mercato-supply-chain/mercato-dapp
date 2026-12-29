import Link from 'next/link'
import { useI18n } from '@/lib/i18n/provider'
import { CheckCircle2 } from 'lucide-react'

export function EventThankYou() {
  const { t } = useI18n()
  return (
    <div role="status" className="mx-auto max-w-xl text-center">
      <CheckCircle2 className="mx-auto mb-5 size-12 text-primary" aria-hidden />
      <h2 className="market-heading">{t('events.common.thankYouTitle')}</h2>
      <p className="mx-auto mb-7 mt-4 max-w-md text-pretty leading-relaxed text-muted-foreground">{t('events.common.thankYouBody')}</p>
      <Link href="/how-it-works" className="market-action">{t('events.common.thankYouCta')}</Link>
    </div>
  )
}
