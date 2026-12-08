'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { OrderForm } from './order-form'
import { DealSummaryCard } from './deal-summary-card'
import { HowItWorksCard } from './how-it-works-card'
import { useI18n } from '@/lib/i18n/provider'
import type { CreateDealFormData, PayableSupplier } from '../types'

interface CreateDealFormBodyProps {
  formData: CreateDealFormData
  suppliers: PayableSupplier[]
  totalAmount: number
  fundingTotal: number
  feeAmount: number
  platformFeePercent: number
  yieldAPR: number
  estimatedEarnings: number
  canSubmit: boolean
  supplierLogoUrl?: string | null
  isConnected: boolean
  isSubmitting: boolean
  handleSubmit: () => void
  handleConnect: () => void
  updateFormData: (field: keyof CreateDealFormData, value: string) => void
  handleSupplierSelect: (supplierId: string) => void
  copy?: {
    badge: string
    title: string
    description: string
    submit: string
    submitting: string
  }
  requireWallet?: boolean
  showHowItWorks?: boolean
}

export function CreateDealFormBody({
  formData,
  suppliers,
  totalAmount,
  fundingTotal,
  feeAmount,
  platformFeePercent,
  yieldAPR,
  estimatedEarnings,
  canSubmit,
  supplierLogoUrl,
  isConnected,
  isSubmitting,
  handleSubmit,
  handleConnect,
  updateFormData,
  handleSupplierSelect,
  copy,
  requireWallet = true,
  showHowItWorks = true,
}: CreateDealFormBodyProps) {
  const { t } = useI18n()
  const badge = copy?.badge ?? t('createDeal.badge')
  const title = copy?.title ?? t('createDeal.title')
  const description = copy?.description ?? t('createDeal.description')
  const submitLabel = copy?.submit ?? t('createDeal.create')
  const submittingLabel = copy?.submitting ?? t('createDeal.creating')

  return (
    <>
      <div className="mb-8 max-w-2xl">
        <Badge className="mb-3" variant="secondary">
          {badge}
        </Badge>
        <h1 className="mb-2 text-4xl font-bold tracking-tight">{title}</h1>
        <p className="text-lg text-muted-foreground">{description}</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <OrderForm
            formData={formData}
            suppliers={suppliers}
            totalAmount={totalAmount}
            onUpdate={updateFormData}
            onSupplierSelect={handleSupplierSelect}
          />

          <div className="mt-8 flex justify-end">
            {!requireWallet || isConnected ? (
              <Button type="button" onClick={handleSubmit} disabled={!canSubmit || isSubmitting}>
                {isSubmitting ? submittingLabel : submitLabel}
              </Button>
            ) : (
              <Button type="button" onClick={handleConnect}>
                {t('createDeal.connectWalletContinue')}
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <DealSummaryCard
            formData={formData}
            productName={formData.productName}
            supplierLogoUrl={supplierLogoUrl}
            totalAmount={totalAmount}
            fundingTotal={fundingTotal}
            feeAmount={feeAmount}
            platformFeePercent={platformFeePercent}
            yieldAPR={totalAmount > 0 ? yieldAPR : undefined}
            estimatedEarnings={totalAmount > 0 ? estimatedEarnings : undefined}
          />
          {showHowItWorks ? <HowItWorksCard /> : null}
        </div>
      </div>
    </>
  )
}
