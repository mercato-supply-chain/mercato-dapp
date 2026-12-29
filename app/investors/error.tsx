'use client'

import { LocalizedErrorBoundary } from '@/components/errors/localized-error-boundary'
import { useI18n } from '@/lib/i18n/provider'

export default function InvestorsError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const { t } = useI18n()

  return (
    <main id="main" tabIndex={-1} className="market-wrap finance-workspace py-10">
      <LocalizedErrorBoundary
        error={error}
        reset={reset}
        title={t('errorBoundary.directoryTitle')}
        description={t('errorBoundary.directoryDescription')}
        actionLabel={t('errorBoundary.retry')}
        variant="card"
      />
    </main>
  )
}
