'use client'

import { useState } from 'react'
import { BadgeCheck, Check, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { truncatePublicKey } from '@/lib/mercato-wallet'
import { SupplierLogo } from '@/components/suppliers/supplier-logo'
import { getCountryLabel, getSectorLabel } from '@/lib/constants'
import { formatAmount } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils'
import type { DealForm } from '@/hooks/use-create-deal-form'
import type { CreateDealFormData, PayableSupplier } from '../types'

type StepProps = { form: DealForm; showErrors: boolean }

const inputStyle = 'h-12 rounded-xl px-4 tabular-nums aria-[invalid=true]:border-destructive'

function FieldError({ name, error }: { name: keyof CreateDealFormData; error?: string }) {
  const { t } = useI18n()
  if (!error) return null
  return <p role="alert" id={`${name}-error`} className="text-sm text-destructive">{t(`createDeal.${error}`)}</p>
}

function errorProps(field: keyof CreateDealFormData, error?: string) {
  return {
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${field}-error` : undefined,
  }
}

export function SupplierPicker({ form, suppliers, loading, loadError, showErrors }: StepProps & {
  suppliers: PayableSupplier[]
  loading: boolean
  loadError?: boolean
}) {
  const { t, messages } = useI18n()
  // Keep the current payee in view when returning from review, without moving rows on selection.
  const [initialSupplier] = useState(form.selectedSupplier)
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const error = showErrors ? form.errors.supplierId : undefined
  const options = initialSupplier
    ? [initialSupplier, ...suppliers.filter(({ id }) => id !== initialSupplier.id)]
    : suppliers
  const matches = options.flatMap((supplier) => {
    const { sector, country } = supplier
    const sectorLabel = sector && (messages.geo.sectors[sector as keyof typeof messages.geo.sectors] ?? getSectorLabel(sector))
    const countryLabel = country && (messages.geo.countries[country as keyof typeof messages.geo.countries] ?? getCountryLabel(country))
    const meta = [sectorLabel, countryLabel].filter(Boolean).join(' · ')
    const text = [supplier.company_name, supplier.bio, meta, supplier.address].join(' ')
    return text.toLowerCase().includes(needle) ? [{ supplier, meta }] : []
  })

  if (loading) return (
    <div role="status" className="space-y-3">
      <p className="text-sm text-muted-foreground">{t('suppliersPage.loading')}</p>
      {[1, 2, 3].map((key) => <div key={key} className="h-20 rounded-xl bg-muted motion-safe:animate-pulse" />)}
    </div>
  )

  if (loadError || suppliers.length === 0) return (
    <div className="rounded-2xl border border-dashed p-6">
      <p role="status" className="text-sm text-muted-foreground">
        {t(loadError ? 'createDeal.supplierError' : 'createDeal.noPayableSuppliers')}
      </p>
      <Button type="button" variant="outline" className="mt-4" onClick={() => window.location.reload()}>
        {t('dealDetail.retry')}
      </Button>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-4 size-4 text-muted-foreground" aria-hidden />
        <Input
          type="text"
          id="supplier-search"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t('createDeal.supplierSearch')}
          placeholder={t('createDeal.supplierSearch')}
          className={cn(inputStyle, 'px-11')}
          {...errorProps('supplierId', error)}
        />
        {query && (
          <button type="button" aria-label={t('deals.clearSearch')} className="absolute right-1 top-1 grid size-10 place-items-center rounded-full text-muted-foreground hover:text-primary"
            onClick={() => { setQuery(''); document.getElementById('supplier-search')?.focus() }}>
            <X size={17} aria-hidden />
          </button>
        )}
      </div>
      <FieldError name="supplierId" error={error} />
      {form.formData.supplierId && !form.selectedSupplier && (
        <p role="alert" className="text-sm text-destructive">{t('createDeal.supplierWalletMissing')}</p>
      )}
      {form.selectedSupplier && !matches.some(({ supplier }) => supplier.id === form.selectedSupplier?.id) && (
        <p className="text-sm font-medium text-primary [overflow-wrap:anywhere]">
          {t('createDeal.selectedName', { name: form.selectedSupplier.company_name })}
        </p>
      )}
      {matches.length === 0 ? (
        <p role="status" className="py-8 text-center text-sm text-muted-foreground">{t('createDeal.noSupplierMatch')}</p>
      ) : (
        <div role="radiogroup" aria-label={t('createDeal.supplierHeading')} className="-m-1 max-h-[min(40dvh,23rem)] space-y-2 overflow-y-auto p-1 lg:max-h-[clamp(13rem,calc(100dvh-34rem),25rem)]">
          {matches.map(({ supplier, meta }) => {
            const selected = supplier.id === form.formData.supplierId
            return (
              <label key={supplier.id} className={cn(
                'flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 sm:gap-4',
                selected ? 'border-primary bg-mist dark:bg-primary/10' : 'hover:border-primary/40 hover:bg-muted/40',
              )}>
                <input
                  type="radio"
                  className="sr-only"
                  name="supplier"
                  value={supplier.id}
                  checked={selected}
                  onChange={() => form.handleSupplierSelect(supplier.id)}
                />
                <SupplierLogo logoUrl={supplier.logo_url} companyName={supplier.company_name} size="md" className="max-sm:hidden" />
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 font-semibold tracking-tight">
                      {supplier.company_name}
                      {supplier.verified && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label={t('common.verified')} role="img" />}
                    </span>
                    <span className="text-xs text-muted-foreground" title={supplier.address}>{truncatePublicKey(supplier.address)}</span>
                  </span>
                  {meta && <span className="mt-1 block text-sm text-muted-foreground">{meta}</span>}
                  {supplier.bio && <span className="mt-1 line-clamp-2 text-sm text-muted-foreground">{supplier.bio}</span>}
                </span>
                <span aria-hidden className={cn('grid size-5 shrink-0 place-items-center rounded-full border', selected ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/50')}>
                  {selected && <Check size={14} strokeWidth={3} />}
                </span>
              </label>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function OrderFields({ form, showErrors }: StepProps) {
  const { t, locale } = useI18n()
  const { formData, updateFormData, totalAmount } = form
  const errors = showErrors ? form.errors : {}
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="product-name">{t('createDeal.productName')}</Label>
        <Input
          id="product-name" required maxLength={160} className={inputStyle}
          value={formData.productName}
          onChange={(event) => updateFormData('productName', event.target.value)}
          placeholder={t('createDeal.productNamePlaceholder')}
          {...errorProps('productName', errors.productName)}
        />
        <FieldError name="productName" error={errors.productName} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="quantity">{t('createDeal.quantity')}</Label>
          <Input
            id="quantity" required type="number" inputMode="numeric" min={1} step={1}
            value={formData.quantity} className={inputStyle}
            onChange={(event) => updateFormData('quantity', event.target.value)}
            placeholder={t('createDeal.quantityPlaceholder')}
            {...errorProps('quantity', errors.quantity)}
          />
          <FieldError name="quantity" error={errors.quantity} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="unit-price">{t('createDeal.unitPrice')}</Label>
          <Input
            id="unit-price" required type="number" inputMode="decimal" min={0.01} step={0.01}
            value={formData.unitPrice} className={inputStyle}
            onChange={(event) => updateFormData('unitPrice', event.target.value)}
            placeholder={formatAmount(locale, 0)}
            {...errorProps('unitPrice', errors.unitPrice)}
          />
          <FieldError name="unitPrice" error={errors.unitPrice} />
          {totalAmount > 0 && Number(formData.unitPrice) !== form.roundedUnitPrice &&
            <p className="text-xs text-muted-foreground">{t('createDeal.roundingHint')}</p>}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="order-notes">{t('createDeal.descriptionOptional')}</Label>
        <Textarea
          id="order-notes" value={formData.description} rows={4} maxLength={2000}
          className="rounded-xl px-4 py-3"
          onChange={(event) => updateFormData('description', event.target.value)}
          placeholder={t('createDeal.descriptionPlaceholder')}
          {...errorProps('description', errors.description)}
        />
        <FieldError name="description" error={errors.description} />
      </div>
    </div>
  )
}

const windows = ['3', '7', '14']
const terms = ['30', '45', '60', '75', '90']

function DayOptions({ name, values, value, onSelect }: {
  name: string
  values: string[]
  value: string
  onSelect: (value: string) => void
}) {
  const { t } = useI18n()
  return (
    <div className={cn(
      'grid gap-2 sm:flex sm:flex-wrap',
      name === 'funding-window' ? 'grid-cols-2' : values.length === 5 ? 'grid-cols-5' : 'grid-cols-3',
    )}>
      {values.map((option) => (
        <label key={option} className={cn(
          'flex min-h-12 flex-auto cursor-pointer items-center justify-center rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
          name === 'term' && 'max-sm:flex-col max-sm:px-1',
          option === value ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/50',
        )}>
          <input type="radio" name={name} value={option} className="sr-only" checked={option === value} onChange={() => onSelect(option)} />
          {option === 'custom' ? t('createDeal.fundingWindowCustom') : <>{option}<span className={cn('ml-1', name === 'term' && 'max-sm:ml-0 max-sm:text-xs')}> {t('common.days')}</span></>}
        </label>
      ))}
    </div>
  )
}

export function TermFields({ form, showErrors }: StepProps) {
  const { t } = useI18n()
  const { formData, updateFormData } = form
  const [custom, setCustom] = useState(!windows.includes(formData.fundingWindowDays))
  const error = showErrors ? form.errors.fundingWindowDays : undefined

  return (
    <div className="space-y-7">
      <fieldset className="min-w-0 space-y-3">
        <legend className="font-semibold">{t('createDeal.fundingWindow')}</legend>
        <p className="text-sm leading-relaxed text-muted-foreground">{t('createDeal.windowHint')}</p>
        <DayOptions
          name="funding-window" values={[...windows, 'custom']}
          value={custom ? 'custom' : formData.fundingWindowDays}
          onSelect={(value) => {
            setCustom(value === 'custom')
            updateFormData('fundingWindowDays', value === 'custom' ? '' : value)
            if (value === 'custom') requestAnimationFrame(() => document.getElementById('funding-window-custom')?.focus())
          }}
        />
        {custom && (
          <div className="space-y-2">
            <Label htmlFor="funding-window-custom">{t('createDeal.customDays')}</Label>
            <Input
              id="funding-window-custom" type="number" inputMode="numeric" required min={1} max={365} step={1}
              placeholder="10" value={formData.fundingWindowDays} className={cn(inputStyle, 'max-w-40')}
              onChange={(event) => updateFormData('fundingWindowDays', event.target.value)}
              {...errorProps('fundingWindowDays', error)}
            />
            <FieldError name="fundingWindowDays" error={error} />
          </div>
        )}
        {form.windowChanged && form.isFundingWindowValid && <p role="status" className="text-sm text-primary">{t('editDeal.resetWindow')}</p>}
      </fieldset>
      <fieldset className="min-w-0 space-y-3 border-t pt-4">
        <legend className="pr-3 font-semibold">{t('createDeal.dealTerm')}</legend>
        <p className="text-sm leading-relaxed text-muted-foreground">{t('createDeal.repayHint')}</p>
        <DayOptions
          name="term"
          values={!terms.includes(formData.term) && !form.errors.term ? [...terms, formData.term] : terms}
          value={formData.term} onSelect={(value) => updateFormData('term', value)}
        />
        <FieldError name="term" error={showErrors ? form.errors.term : undefined} />
      </fieldset>
    </div>
  )
}
