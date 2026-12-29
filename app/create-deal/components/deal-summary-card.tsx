'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { ChevronDown, ReceiptText } from 'lucide-react'
import { formatAmount, intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import type { DealForm } from '@/hooks/use-create-deal-form'
import { normalizeUSDC } from '@/lib/format'

function AmountRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="ml-auto font-medium tabular-nums">{value}</dd>
    </div>
  )
}

export function DealSummaryCard({ form, compact }: { form: DealForm; compact: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const { t, locale } = useI18n()
  const { formData, totalAmount, repayment, yieldAPR, feeAmount, platformFeePercent, fundingTotal } = form
  const amount = (n: number) => totalAmount > 0 ? formatAmount(locale, n) : '—'
  const rate = yieldAPR.toLocaleString(intlLocales[locale], { maximumFractionDigits: 2 })
  const releaseFees = normalizeUSDC(repayment.total - repayment.investorPayout)

  const windowLabel = form.fundingWindowDays === 1
    ? t('createDeal.day')
    : t('createDeal.days', { n: form.fundingWindowDays })

  return (
    <section className="rounded-2xl bg-mist [overflow-wrap:anywhere] dark:bg-muted">
      {compact && (
        <button
          type="button"
          className="flex w-full items-center justify-between gap-4 rounded-2xl p-5 text-left lg:hidden"
          aria-expanded={expanded}
          aria-controls="deal-summary"
          onClick={() => setExpanded(!expanded)}
        >
          <span>
            <span className="block text-sm text-muted-foreground">{t('createDeal.repayEstimate')}</span>
            <span aria-live="polite" className="mt-1 block text-xl font-semibold tabular-nums text-pine dark:text-foreground">
              {amount(repayment.total)} USDC
            </span>
          </span>
          <ChevronDown aria-hidden className={cn('size-5 shrink-0 text-primary', expanded && 'rotate-180')} />
        </button>
      )}
      <div id="deal-summary" className={cn('p-5 sm:p-7', compact && 'max-lg:pt-0', compact && !expanded && 'max-lg:hidden')}>
        <div className="mb-5 flex items-center justify-between gap-2">
          <h3 className="text-xl font-semibold tracking-tight text-pine dark:text-foreground">{t('createDeal.summaryTitle')}</h3>
          <ReceiptText aria-hidden className="size-5 text-primary" />
        </div>
        <div className="space-y-1 border-b border-dashed border-primary/25 pb-5">
          <p className="font-medium">{formData.supplierName || t('createDeal.summaryNotSet')}</p>
          {formData.productName.trim() && (
            <p className="line-clamp-2 text-sm text-muted-foreground">{formData.productName.trim()}</p>
          )}
          {totalAmount > 0 && (
            <p className="text-sm tabular-nums text-muted-foreground">
              {Number(formData.quantity).toLocaleString(intlLocales[locale])} × {formatAmount(locale, form.roundedUnitPrice)} USDC
            </p>
          )}
        </div>
        <dl className="mt-5 space-y-3">
          <AmountRow label={t('createDeal.summarySupplierReceives')} value={amount(totalAmount)} />
          <AmountRow label={totalAmount > 0 ? t('createDeal.interest', { rate }) : t('createDeal.interestLabel')} value={amount(repayment.interest)} />
          <AmountRow label={t('createDeal.releaseFees')} value={amount(releaseFees)} />
        </dl>
        <div className={cn('my-5 border-y border-dashed border-primary/25 py-5', compact && 'max-lg:hidden')}>
          <p className="text-sm font-medium">{t('createDeal.repayEstimate')}</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-pine dark:text-foreground" aria-live="polite" aria-atomic>
            <span className="sr-only">{t('createDeal.repayEstimate')} </span>
            {amount(repayment.total)} <span className="text-base font-medium text-muted-foreground">USDC</span>
          </p>
        </div>
        <dl className={cn('space-y-3', compact && 'max-lg:mt-3')}>
          <AmountRow label={t('createDeal.summaryFundingWindow')} value={form.isFundingWindowValid ? windowLabel : '—'} />
          <AmountRow label={t('createDeal.dealTerm')} value={t('createDeal.days', { n: Number(formData.term) })} />
        </dl>
        {totalAmount > 0 ? (
          <details className="group mt-5 border-t border-primary/15 pt-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-primary [&::-webkit-details-marker]:hidden">
              {t('createDeal.investorDetails')}
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <dl className="mt-4 space-y-3">
              <AmountRow label={t('createDeal.summaryPlatformFee', { percent: platformFeePercent })} value={amount(feeAmount)} />
              <AmountRow label={t('createDeal.summaryInvestorPays')} value={amount(fundingTotal)} />
              <AmountRow label={t('createDeal.investorReceives')} value={amount(repayment.investorPayout)} />
            </dl>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t('createDeal.investorHint')}</p>
          </details>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t('createDeal.estimateHint')}</p>
        )}
      </div>
    </section>
  )
}
