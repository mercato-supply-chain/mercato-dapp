'use client'

import { useState } from 'react'
import type { CreateDealFormData, PayableSupplier } from '@/app/create-deal/types'
import { DEFAULT_FORM_DATA } from '@/app/create-deal/types'
import { calculateYieldAPR, calculateYieldAmount } from '@/lib/yield'
import {
  investorFundingTotal,
  platformFeeAmount,
  PLATFORM_FEE_PERCENT,
  repaymentBreakdown,
} from '@/lib/deals/fees'
import { orderTotal } from '@/lib/deals/order-fields'
import { roundUsdc } from '@/lib/deals/repayment-escrow-helpers'

export type DealForm = ReturnType<typeof useCreateDealForm>

export function useCreateDealForm(
  suppliers: PayableSupplier[],
  initialFormData?: CreateDealFormData | null,
  yieldBonusApr = 0,
  preferredSupplier?: PayableSupplier,
) {
  // Use the loaded order immediately, then preserve edits across data refreshes.
  const [draft, setDraft] = useState<CreateDealFormData | null>(null)
  const initial = initialFormData ?? (preferredSupplier
    ? { ...DEFAULT_FORM_DATA, supplierId: preferredSupplier.id, supplierName: preferredSupplier.company_name }
    : DEFAULT_FORM_DATA)
  const formData = draft ?? initial
  const selectedSupplier = suppliers.find((supplier) => supplier.id === formData.supplierId)
  const quantity = Number(formData.quantity)
  const unitPrice = Number(formData.unitPrice)
  const roundedUnitPrice = roundUsdc(unitPrice)
  const termDays = Number(formData.term)
  const fundingWindowDays = Number(formData.fundingWindowDays)
  const productName = formData.productName.trim()

  // Mirror parseDealOrderInput so the preview uses the same rounded unit cost as the API.
  const errors: Partial<Record<keyof CreateDealFormData, string>> = {}
  if (!selectedSupplier || !formData.supplierName) errors.supplierId = 'chooseSupplier'
  if (productName.length < 2 || productName.length > 160) errors.productName = 'invalidProduct'
  if (!Number.isInteger(quantity) || quantity < 1) errors.quantity = 'invalidQuantity'
  if (!Number.isFinite(unitPrice) || roundedUnitPrice <= 0 || unitPrice > 1_000_000_000) {
    errors.unitPrice = 'invalidPrice'
  }
  if (!errors.unitPrice && !Number.isFinite(quantity * roundedUnitPrice * 100)) errors.quantity = 'invalidQuantity'
  if (formData.description.trim().length > 2000) errors.description = 'invalidNotes'
  if (!Number.isInteger(termDays) || termDays < 1 || termDays > 3650) errors.term = 'invalidTerm'
  if (!Number.isInteger(fundingWindowDays) || fundingWindowDays < 1 || fundingWindowDays > 365) {
    errors.fundingWindowDays = 'invalidFundingWindow'
  }

  const totalAmount = errors.quantity || errors.unitPrice ? 0 : orderTotal(quantity, roundedUnitPrice)
  const yieldAPR = totalAmount > 0 && !errors.term
    ? calculateYieldAPR(termDays, totalAmount) + Math.max(0, yieldBonusApr)
    : 0
  const estimatedEarnings = calculateYieldAmount(totalAmount, termDays, yieldAPR)

  const updateFormData = (field: keyof CreateDealFormData, value: string) => {
    setDraft((prev) => ({ ...(prev ?? initial), [field]: value }))
  }

  const handleSupplierSelect = (supplierId: string) => {
    const supplier = suppliers.find((row) => row.id === supplierId)
    if (!supplier) return
    setDraft((prev) => ({
      ...(prev ?? initial),
      supplierId,
      supplierName: supplier.company_name,
    }))
  }

  return {
    formData,
    selectedSupplier,
    totalAmount,
    roundedUnitPrice,
    fundingTotal: investorFundingTotal(totalAmount),
    feeAmount: platformFeeAmount(totalAmount),
    platformFeePercent: PLATFORM_FEE_PERCENT,
    yieldAPR,
    repayment: repaymentBreakdown(totalAmount, estimatedEarnings),
    fundingWindowDays,
    windowChanged: Boolean(initialFormData && Number(initial.fundingWindowDays) !== fundingWindowDays),
    isFundingWindowValid: !errors.fundingWindowDays,
    errors,
    canSubmit: Object.keys(errors).length === 0,
    updateFormData,
    handleSupplierSelect,
  }
}
