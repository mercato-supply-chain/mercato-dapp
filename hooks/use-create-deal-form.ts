'use client'

import { useEffect, useRef, useState } from 'react'
import type { CreateDealFormData, PayableSupplier } from '@/app/create-deal/types'
import { DEFAULT_FORM_DATA } from '@/app/create-deal/types'
import { calculateYieldAPR, calculateYieldAmount } from '@/lib/yield'
import {
  investorFundingTotal,
  platformFeeAmount,
  PLATFORM_FEE_PERCENT,
} from '@/lib/deals/fees'
import { orderTotal } from '@/lib/deals/order-fields'

export function useCreateDealForm(
  suppliers: PayableSupplier[],
  initialFormData?: CreateDealFormData | null,
) {
  const [formData, setFormData] = useState<CreateDealFormData>(DEFAULT_FORM_DATA)
  const hydratedInitial = useRef(false)

  useEffect(() => {
    if (!initialFormData || hydratedInitial.current) return
    setFormData(initialFormData)
    hydratedInitial.current = true
  }, [initialFormData])

  const selectedSupplier = suppliers.find((supplier) => supplier.id === formData.supplierId) ?? null

  const parsedQuantity = Number(formData.quantity)
  const isQuantityValid = Number.isInteger(parsedQuantity) && parsedQuantity > 0
  const parsedUnitPrice = Number(formData.unitPrice)
  const isUnitPriceValid = Number.isFinite(parsedUnitPrice) && parsedUnitPrice > 0
  const productName = formData.productName.trim()

  const totalAmount =
    isQuantityValid && isUnitPriceValid ? orderTotal(parsedQuantity, parsedUnitPrice) : 0

  const fundingTotal = investorFundingTotal(totalAmount)
  const feeAmount = platformFeeAmount(totalAmount)

  const parsedTerm = Number(formData.term)
  const isTermValid = Number.isInteger(parsedTerm) && parsedTerm > 0
  const termDays = isTermValid ? parsedTerm : 60

  const yieldAPR = totalAmount > 0 ? calculateYieldAPR(termDays, totalAmount) : 0
  const estimatedEarnings =
    totalAmount > 0 ? calculateYieldAmount(totalAmount, termDays, yieldAPR) : 0

  const fundingWindowDays = Number(formData.fundingWindowDays)
  const isFundingWindowValid = Number.isInteger(fundingWindowDays) && fundingWindowDays > 0

  const canSubmit =
    Boolean(formData.supplierId && formData.supplierName) &&
    productName.length >= 2 &&
    isQuantityValid &&
    isUnitPriceValid &&
    isTermValid &&
    isFundingWindowValid

  const updateFormData = (field: keyof CreateDealFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSupplierSelect = (supplierId: string) => {
    const supplier = suppliers.find((row) => row.id === supplierId)
    if (!supplier) return
    setFormData((prev) => ({
      ...prev,
      supplierId,
      supplierName: supplier.company_name,
    }))
  }

  return {
    formData,
    selectedSupplier,
    totalAmount,
    fundingTotal,
    feeAmount,
    platformFeePercent: PLATFORM_FEE_PERCENT,
    termDays,
    yieldAPR,
    estimatedEarnings,
    fundingWindowDays,
    isFundingWindowValid,
    canSubmit,
    updateFormData,
    handleSupplierSelect,
  }
}
