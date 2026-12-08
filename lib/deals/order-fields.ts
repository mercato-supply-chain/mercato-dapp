import { isLikelyStellarAccountId } from '@/lib/defindex/stellar-address'
import { roundUsdc } from '@/lib/deals/repayment-escrow-helpers'

export type DealOrderInput = {
  supplierId: string
  productName: string
  description: string | null
  quantity: number
  unitPrice: number
  termDays: number
  fundingWindowDays: number
  supplierName: string
}

type OrderBody = {
  supplierId?: string
  productName?: string
  description?: string | null
  quantity?: number
  unitPrice?: number
  termDays?: number
  fundingWindowDays?: number
  supplierName?: string
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value > 0
}

export function orderTotal(quantity: number, unitPrice: number): number {
  return roundUsdc(quantity * unitPrice)
}

/** Shared checks for creating and editing a purchase order. */
export function parseDealOrderInput(
  body: OrderBody | null,
): { ok: true; value: DealOrderInput } | { ok: false; error: string } {
  if (!body?.supplierId?.trim()) {
    return { ok: false, error: 'supplierId is required' }
  }

  const productName = body.productName?.trim() ?? ''
  if (productName.length < 2 || productName.length > 160) {
    return { ok: false, error: 'productName must be between 2 and 160 characters' }
  }

  const quantity = Number(body.quantity)
  const unitPrice = Number(body.unitPrice)
  const termDays = Number(body.termDays)
  const fundingWindowDays = Number(body.fundingWindowDays)

  if (!isPositiveInteger(quantity)) {
    return { ok: false, error: 'quantity must be a positive integer' }
  }
  if (!Number.isFinite(unitPrice) || unitPrice <= 0 || unitPrice > 1_000_000_000) {
    return { ok: false, error: 'unitPrice must be a positive amount' }
  }
  if (!isPositiveInteger(termDays) || termDays > 3650) {
    return { ok: false, error: 'termDays must be a positive integer' }
  }
  if (!isPositiveInteger(fundingWindowDays) || fundingWindowDays > 365) {
    return { ok: false, error: 'fundingWindowDays must be a positive integer' }
  }

  const description = body.description?.trim() || null
  if (description && description.length > 2000) {
    return { ok: false, error: 'description is too long' }
  }

  return {
    ok: true,
    value: {
      supplierId: body.supplierId.trim(),
      productName,
      description,
      quantity,
      unitPrice: roundUsdc(unitPrice),
      termDays,
      fundingWindowDays,
      supplierName: body.supplierName?.trim() || '',
    },
  }
}

export function payableSupplierAddress(address: string | null | undefined): string | null {
  const trimmed = address?.trim() ?? ''
  return isLikelyStellarAccountId(trimmed) ? trimmed : null
}
