'use client'

import { Pencil } from 'lucide-react'
import type { ReactNode } from 'react'
import type { DealForm } from '@/hooks/use-create-deal-form'
import { SupplierLogo } from '@/components/suppliers/supplier-logo'
import { formatAmount, intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'

type ReviewProps = {
  form: DealForm
  onChange: (step: number) => void
  disabled: boolean
}

export function OrderReview({ form, onChange, disabled }: ReviewProps) {
  const { t, locale } = useI18n()
  const { formData, selectedSupplier } = form
  const windowDuration = form.fundingWindowDays === 1
    ? t('createDeal.day')
    : t('createDeal.days', { n: form.fundingWindowDays })

  function section(index: number, label: string, children: ReactNode) {
    return (
      <section className="space-y-2 py-4 first:pt-0 last:pb-0">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">{label}</h3>
          <button
            type="button"
            aria-label={t('createDeal.changeSection', { section: label })}
            className="inline-flex min-h-10 items-center gap-2 rounded-full px-2 text-sm font-medium text-primary hover:bg-primary/5"
            onClick={() => onChange(index)}
            disabled={disabled}
          >
            <Pencil size={14} aria-hidden />{t('createDeal.change')}
          </button>
        </div>
        {children}
      </section>
    )
  }

  return (
    <div className="divide-y rounded-2xl border p-4 [overflow-wrap:anywhere] sm:px-6 sm:py-5">
      {section(0, t('createDeal.supplier'), (
        <div className="flex items-center gap-3">
          <SupplierLogo companyName={formData.supplierName} logoUrl={selectedSupplier?.logo_url} size="sm" />
          <div className="min-w-0">
            <p>{formData.supplierName}</p>
            <p className="mt-1 break-all text-xs leading-relaxed text-muted-foreground">{selectedSupplier?.address}</p>
          </div>
        </div>
      ))}
      {section(1, t('createDeal.order'), (
        <div className="space-y-1.5">
          <p>{formData.productName.trim()}</p>
          <p className="text-sm tabular-nums text-muted-foreground">
            {Number(formData.quantity).toLocaleString(intlLocales[locale])} × {formatAmount(locale, form.roundedUnitPrice)} USDC
          </p>
          {formData.description.trim() && <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{formData.description.trim()}</p>}
        </div>
      ))}
      {section(2, t('createDeal.terms'), (
        <div className="space-y-2 text-sm">
          <p>{t('createDeal.windowReview', { duration: windowDuration })}</p>
          <p>{t('createDeal.termReview', { duration: t('createDeal.days', { n: formData.term }) })}</p>
          {form.windowChanged && <p className="font-medium text-primary">{t('editDeal.resetWindow')}</p>}
        </div>
      ))}
    </div>
  )
}
