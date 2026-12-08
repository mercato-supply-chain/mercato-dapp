'use client'

import { useState } from 'react'

interface CreateDealParams {
  userId: string | null
  signerAddress: string
  supplierId: string
  productName: string
  description: string
  productQuantity: number
  unitPrice: number
  termDays: number
  yieldBonusApr: number
  supplierName: string
  fundingWindowDays: number
}

export function useCreateDealSubmit() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (
    params: CreateDealParams,
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    setIsSubmitting(true)
    setError(null)

    try {
      if (!params.userId) return { ok: false, error: 'User not authenticated' }
      if (!params.signerAddress) throw new Error('Wallet not connected')

      const response = await fetch('/api/deals/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplierId: params.supplierId,
          productName: params.productName,
          quantity: params.productQuantity,
          unitPrice: params.unitPrice,
          termDays: params.termDays,
          fundingWindowDays: params.fundingWindowDays,
          description: params.description,
          supplierName: params.supplierName,
          yieldBonusApr: params.yieldBonusApr,
        }),
      })

      const payload = (await response.json().catch(() => null)) as { error?: string } | null
      if (!response.ok) {
        throw new Error(payload?.error || 'Failed to create deal')
      }

      fetch('/api/referral/milestone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ milestone: 'deal_created' }),
      }).catch(() => {})

      return { ok: true }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred'
      console.error('Error creating deal:', err)
      setError(message)
      return { ok: false, error: message }
    } finally {
      setIsSubmitting(false)
    }
  }

  return { submit, isSubmitting, error }
}
