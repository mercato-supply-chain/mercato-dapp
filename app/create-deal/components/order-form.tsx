'use client'

import { useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatUSDC } from '@/lib/format'
import { truncatePublicKey } from '@/lib/mercato-wallet'
import { SupplierLogo } from '@/components/suppliers/supplier-logo'
import { getCountryLabel, getSectorLabel } from '@/lib/constants'
import type { CreateDealFormData, PayableSupplier } from '../types'
import { useI18n } from '@/lib/i18n/provider'

const PRESET_FUNDING_WINDOWS = ['3', '7', '14']

interface OrderFormProps {
  formData: CreateDealFormData
  suppliers: PayableSupplier[]
  totalAmount: number
  onUpdate: (field: keyof CreateDealFormData, value: string) => void
  onSupplierSelect: (supplierId: string) => void
}

export function OrderForm({
  formData,
  suppliers,
  totalAmount,
  onUpdate,
  onSupplierSelect,
}: OrderFormProps) {
  const { t, messages } = useI18n()
  const [query, setQuery] = useState('')
  const isCustomFundingWindow =
    formData.fundingWindowDays !== '' &&
    !PRESET_FUNDING_WINDOWS.includes(formData.fundingWindowDays)

  const visibleSuppliers = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return suppliers
    return suppliers.filter((supplier) => {
      const haystack = `${supplier.company_name} ${supplier.bio ?? ''}`.toLowerCase()
      return haystack.includes(needle)
    })
  }, [query, suppliers])

  const countryLabel = (code: string) =>
    messages.geo.countries[code as keyof typeof messages.geo.countries] ?? getCountryLabel(code)
  const sectorLabel = (code: string) =>
    messages.geo.sectors[code as keyof typeof messages.geo.sectors] ?? getSectorLabel(code)

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">{t('createDeal.supplierHeading')}</h2>
          <p className="max-w-prose text-sm text-muted-foreground">
            {t('createDeal.supplierHeadingHelp')}
          </p>
        </div>
        <Label htmlFor="supplier-search" className="sr-only">
          {t('createDeal.supplierSearch')}
        </Label>
        <Input
          id="supplier-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('createDeal.supplierSearch')}
        />
        {suppliers.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-sm text-muted-foreground">
            {t('createDeal.noPayableSuppliers')}
          </p>
        ) : (
          <div role="radiogroup" aria-label={t('createDeal.supplierHeading')} className="space-y-2">
            {visibleSuppliers.length === 0 ? (
              <p className="px-1 py-6 text-sm text-muted-foreground">{t('createDeal.noSupplierMatch')}</p>
            ) : (
              visibleSuppliers.map((supplier) => {
                const selected = supplier.id === formData.supplierId
                return (
                  <button
                    key={supplier.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSupplierSelect(supplier.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      selected ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <SupplierLogo
                      logoUrl={supplier.logo_url}
                      companyName={supplier.company_name}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <span className="font-medium">{supplier.company_name}</span>
                        <span className="text-xs text-muted-foreground">
                          {truncatePublicKey(supplier.address)}
                        </span>
                      </span>
                      {supplier.bio ? (
                        <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">
                          {supplier.bio}
                        </span>
                      ) : null}
                      {supplier.sector || supplier.country ? (
                        <span className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                          {supplier.sector ? <span>{sectorLabel(supplier.sector)}</span> : null}
                          {supplier.country ? <span>{countryLabel(supplier.country)}</span> : null}
                        </span>
                      ) : null}
                    </span>
                  </button>
                )
              })
            )}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">{t('createDeal.goodsHeading')}</h2>
          <p className="max-w-prose text-sm text-muted-foreground">{t('createDeal.goodsHeadingHelp')}</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="product-name">{t('createDeal.productName')}</Label>
          <Input
            id="product-name"
            value={formData.productName}
            onChange={(event) => onUpdate('productName', event.target.value)}
            placeholder={t('createDeal.productNamePlaceholder')}
            maxLength={160}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="quantity">{t('createDeal.quantity')}</Label>
            <Input
              id="quantity"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={formData.quantity}
              onChange={(event) => onUpdate('quantity', event.target.value)}
              placeholder={t('createDeal.quantityPlaceholder')}
              className="tabular-nums"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="unit-price">{t('createDeal.unitPrice')}</Label>
            <Input
              id="unit-price"
              type="number"
              inputMode="decimal"
              min={0.01}
              step={0.01}
              value={formData.unitPrice}
              onChange={(event) => onUpdate('unitPrice', event.target.value)}
              placeholder="0.00"
              className="tabular-nums"
            />
          </div>
        </div>
        {totalAmount > 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('createDeal.supplierReceivesLine', { amount: formatUSDC(totalAmount) })}
          </p>
        ) : null}
        <div className="space-y-2">
          <Label htmlFor="order-notes">{t('createDeal.descriptionOptional')}</Label>
          <Textarea
            id="order-notes"
            value={formData.description}
            onChange={(event) => onUpdate('description', event.target.value)}
            placeholder={t('createDeal.descriptionPlaceholder')}
            rows={3}
            maxLength={2000}
          />
        </div>
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">{t('createDeal.termsHeading')}</h2>
          <p className="max-w-prose text-sm text-muted-foreground">{t('createDeal.termsHeadingHelp')}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="term">{t('createDeal.dealTerm')}</Label>
            <Select value={formData.term} onValueChange={(value) => onUpdate('term', value)}>
              <SelectTrigger id="term">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="30">30 {t('common.days')}</SelectItem>
                <SelectItem value="45">45 {t('common.days')}</SelectItem>
                <SelectItem value="60">60 {t('common.days')}</SelectItem>
                <SelectItem value="75">75 {t('common.days')}</SelectItem>
                <SelectItem value="90">90 {t('common.days')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="funding-window">{t('createDeal.fundingWindow')}</Label>
            <Select
              value={isCustomFundingWindow ? 'custom' : formData.fundingWindowDays}
              onValueChange={(value) => {
                if (value === 'custom') {
                  onUpdate('fundingWindowDays', '')
                  return
                }
                onUpdate('fundingWindowDays', value)
              }}
            >
              <SelectTrigger id="funding-window">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3 {t('common.days')}</SelectItem>
                <SelectItem value="7">7 {t('common.days')}</SelectItem>
                <SelectItem value="14">14 {t('common.days')}</SelectItem>
                <SelectItem value="custom">{t('createDeal.fundingWindowCustom')}</SelectItem>
              </SelectContent>
            </Select>
            {formData.fundingWindowDays === '' || isCustomFundingWindow ? (
              <Input
                id="funding-window-custom"
                type="number"
                inputMode="numeric"
                min={1}
                max={365}
                step={1}
                placeholder="10"
                value={formData.fundingWindowDays}
                onChange={(event) => onUpdate('fundingWindowDays', event.target.value)}
                className="max-w-[140px] tabular-nums"
                aria-label={t('createDeal.fundingWindow')}
              />
            ) : null}
          </div>
        </div>
      </section>
    </div>
  )
}
