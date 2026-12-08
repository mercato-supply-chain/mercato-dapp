import type { Deal } from '@/lib/types'
import type { CreateDealFormData } from '@/app/create-deal/types'

type EditableDeal = Pick<
  Deal,
  | 'status'
  | 'fundingStatus'
  | 'investorId'
  | 'fundedAt'
  | 'pymeId'
  | 'productName'
  | 'quantity'
  | 'priceUSDC'
  | 'description'
  | 'supplier'
  | 'supplierId'
  | 'term'
  | 'fundingWindowDays'
>

/** True when no investor has funded the deal yet (open, extended, or expired window). */
export function isDealUnfunded(
  deal: Pick<Deal, 'status' | 'fundingStatus' | 'investorId' | 'fundedAt'>,
): boolean {
  if (deal.investorId || deal.fundedAt) return false
  if (deal.fundingStatus === 'funded') return false
  return deal.status === 'awaiting_funding'
}

/** Creator (PyME) or admin may edit only while the deal remains unfunded. */
export function canEditDeal(
  deal: Pick<Deal, 'status' | 'fundingStatus' | 'investorId' | 'fundedAt' | 'pymeId'>,
  opts: { userId: string | null; isPyme: boolean; isAdmin: boolean },
): boolean {
  if (!opts.userId) return false
  if (!isDealUnfunded(deal)) return false
  return opts.isAdmin || opts.isPyme
}

export function dealToFormData(deal: EditableDeal): CreateDealFormData {
  const unitPrice =
    deal.quantity > 0 && deal.priceUSDC > 0
      ? String(Math.round((deal.priceUSDC / deal.quantity) * 100) / 100)
      : ''

  return {
    supplierId: deal.supplierId ?? '',
    supplierName: deal.supplier || '',
    productName: deal.productName || '',
    description: deal.description ?? '',
    quantity: deal.quantity > 0 ? String(deal.quantity) : '',
    unitPrice,
    term: deal.term > 0 ? String(deal.term) : '60',
    fundingWindowDays:
      deal.fundingWindowDays && deal.fundingWindowDays > 0
        ? String(deal.fundingWindowDays)
        : '7',
  }
}
