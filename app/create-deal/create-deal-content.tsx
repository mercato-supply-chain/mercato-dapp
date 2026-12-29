'use client'

import { useWallet } from '@/hooks/use-wallet'
import { useCreateDealSubmit } from '@/hooks/use-create-deal-submit'
import { useCreateDealInit } from '@/hooks/use-create-deal-init'
import { useCreateDealForm } from '@/hooks/use-create-deal-form'
import { toast } from 'sonner'
import { Navigation } from '@/components/navigation'
import { CreateDealFormBody } from './components/create-deal-form-body'
import { useI18n } from '@/lib/i18n/provider'
import { useRouter, useSearchParams } from 'next/navigation'

export default function CreateDealContent() {
  const { t } = useI18n()
  const router = useRouter()
  const { walletInfo, isConnected, handleConnect } = useWallet()
  const { submit, isSubmitting } = useCreateDealSubmit()
  const { userId, suppliers, isReady, supplierError } = useCreateDealInit()
  const supplierId = useSearchParams().get('supplierId')
  const preferredSupplier = suppliers.find((row) => row.id === supplierId)
  const form = useCreateDealForm(suppliers, undefined, 0, preferredSupplier)

  const handleSubmit = async () => {
    if (!isConnected || !walletInfo?.address) {
      toast.error(t('createDeal.walletRequired'))
      return
    }
    if (!form.isFundingWindowValid) {
      toast.error(t('createDeal.invalidFundingWindow'))
      return
    }

    const result = await submit({
      userId,
      signerAddress: walletInfo.address,
      supplierId: form.formData.supplierId,
      productName: form.formData.productName,
      description: form.formData.description,
      productQuantity: Number(form.formData.quantity),
      unitPrice: Number(form.formData.unitPrice),
      termDays: Number(form.formData.term),
      yieldBonusApr: 0,
      supplierName: form.formData.supplierName,
      fundingWindowDays: form.fundingWindowDays,
    })

    if (result.ok) {
      toast.success(t('createDeal.success'))
      router.push('/dashboard')
    } else {
      toast.error(t('createDeal.errorPrefix', { message: result.error }))
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navigation />
      <main id="main" tabIndex={-1} className="market-wrap finance-workspace py-7 pb-16 sm:pt-10">
        <CreateDealFormBody
          mode="create"
          form={form}
          missingSupplier={Boolean(isReady && supplierId && !preferredSupplier && !supplierError)}
          suppliers={suppliers}
          supplierError={supplierError}
          loading={!isReady}
          isConnected={isConnected && Boolean(walletInfo?.address)}
          isSubmitting={isSubmitting}
          handleSubmit={handleSubmit}
          handleConnect={handleConnect}
        />
      </main>
    </div>
  )
}
