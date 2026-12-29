'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Copy, Check, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/provider'

type Props = {
  companyId: string
}

export function SupplierReferralCard({ companyId }: Props) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const inviteLink = `${origin}/auth/sign-up?ref=${companyId}`

  const handleCopy = async () => {
    await navigator.clipboard.writeText(inviteLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="rounded-2xl bg-mist dark:bg-muted p-5 space-y-3">
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-muted-foreground" aria-hidden />
        <p className="text-sm font-semibold">{t('supplierReferral.title')}</p>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{t('supplierReferral.description')}</p>
      <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-background px-3 py-2">
        <span className="flex-1 truncate text-xs text-muted-foreground">{inviteLink}</span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="min-h-10 shrink-0 gap-1.5 px-2 text-xs"
          onClick={handleCopy}
        >
          {copied ? (
            <><Check className="h-3.5 w-3.5" aria-hidden />{t('supplierReferral.copied')}</>
          ) : (
            <><Copy className="h-3.5 w-3.5" aria-hidden />{t('supplierReferral.copyLink')}</>
          )}
        </Button>
      </div>
      <Button type="button" size="sm" variant="outline" className="w-full" asChild>
        <Link href="/dashboard/referrals">{t('supplierReferral.manageReferrals')}</Link>
      </Button>
    </div>
  )
}
