'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useGetEscrowFromIndexerByContractIds } from '@trustless-work/escrow/hooks'
import type { GetEscrowsFromIndexerResponse } from '@trustless-work/escrow'
import { CheckCircle2, FilePlus2, ShieldCheck } from 'lucide-react'
import { PendingApprovals } from './pending-approvals'
import { CreateRepaymentEscrows } from './create-repayment-escrows'
import { ReleaseFundsFallback } from './release-funds-fallback'
import type { CreateEscrowItem, PendingApprovalItem, ReleaseFallbackItem } from '@/lib/admin/types'
import { useI18n } from '@/lib/i18n/provider'
import { useAdminRefresh } from '@/components/dashboard/admin/admin-subnav'
import { useRepaymentCommandRefresh } from '@/hooks/use-repayment-command-refresh'

interface AdminEscrowsProviderProps {
  items: PendingApprovalItem[]
  createEscrowItems: CreateEscrowItem[]
  releaseFallbackItems: ReleaseFallbackItem[]
}

/**
 * Fetches escrow data once for all contract IDs (from both sections)
 * and passes to children to avoid duplicate getEscrowByContractIds calls.
 */
export function AdminEscrowsProvider({
  items,
  createEscrowItems,
  releaseFallbackItems,
}: AdminEscrowsProviderProps) {
  const { t } = useI18n()
  const [indexerError, setIndexerError] = useState(false)
  const refreshEpoch = useAdminRefresh()
  const { epoch, refreshAfterCommand } = useRepaymentCommandRefresh()
  const { getEscrowByContractIds } = useGetEscrowFromIndexerByContractIds()
  const getEscrowRef = useRef(getEscrowByContractIds)
  getEscrowRef.current = getEscrowByContractIds

  const contractIds = useMemo(
    () =>
      [
        ...new Set(
          [
            ...items.map((i) => i.escrowContractAddress),
            ...releaseFallbackItems.map((i) => i.escrowContractAddress),
          ].filter(Boolean),
        ),
      ] as string[],
    [items, releaseFallbackItems],
  )

  const contractIdsKey = useMemo(
    () => (contractIds.length ? contractIds.slice().sort().join(',') : ''),
    [contractIds],
  )

  const [escrowsByContractId, setEscrowsByContractId] = useState<
    Map<string, GetEscrowsFromIndexerResponse>
  >(new Map())

  useEffect(() => {
    if (!contractIdsKey) {
      setEscrowsByContractId(new Map())
      return
    }
    let cancelled = false
    const ids = contractIdsKey.split(',').filter(Boolean)
    getEscrowRef
      .current({ contractIds: ids })
      .then((escrows) => {
        if (cancelled || !escrows) return
        const map = new Map<string, GetEscrowsFromIndexerResponse>()
        for (const e of escrows) {
          if (e.contractId) map.set(e.contractId, e)
        }
        setIndexerError(false)
        setEscrowsByContractId(map)
      })
      .catch(() => {
        if (cancelled) return
        setIndexerError(true)
        setEscrowsByContractId(new Map())
      })
    return () => {
      cancelled = true
    }
  }, [contractIdsKey, epoch, refreshEpoch])

  // Release-ready items already appear in the manage queue — only surface a
  // compact release strip when Approvals has no manage items but Releases does.
  const showInlineReleaseQueue = releaseFallbackItems.length > 0 && items.length === 0

  return (
    <div className="space-y-9">
      {indexerError && contractIdsKey && (
        <p
          role="alert"
          className="rounded-xl bg-amber-100 p-4 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-200"
        >
          {t('adminTools.indexerError')}
        </p>
      )}
      {createEscrowItems.length > 0 ? (
        <section id="setup" className="scroll-mt-24 space-y-4">
          <header>
            <h2 className="workspace-heading flex items-center gap-2 [&_svg]:shrink-0 [&_svg]:text-primary">
              <FilePlus2 className="h-5 w-5" aria-hidden />
              {t('adminCreateEscrow.cardTitle')}{' '}
              <span className="rounded-full bg-muted px-2.5 py-1 text-sm tracking-normal">
                {createEscrowItems.length}
              </span>
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t('adminCreateEscrow.cardDescription')}
            </p>
          </header>
          <div>
            <CreateRepaymentEscrows items={createEscrowItems} onAfterCommand={refreshAfterCommand} />
          </div>
        </section>
      ) : null}

      <section id="milestones" className="scroll-mt-24 space-y-4">
        <header>
          <h2 className="workspace-heading flex items-center gap-2 [&_svg]:shrink-0 [&_svg]:text-primary">
            <ShieldCheck className="h-5 w-5" aria-hidden />
            {t('adminEscrows.pendingCardTitle')}{' '}
            <span className="rounded-full bg-muted px-2.5 py-1 text-sm tracking-normal">
              {items.length}
            </span>
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {t('adminEscrows.pendingCardDescription')}
          </p>
        </header>
        <div>
          <PendingApprovals
            items={items}
            escrowsByContractId={escrowsByContractId}
            onAfterCommand={refreshAfterCommand}
          />
        </div>
      </section>

      {showInlineReleaseQueue ? (
        <section className="space-y-4">
          <header>
            <h2 className="workspace-heading flex items-center gap-2 [&_svg]:shrink-0 [&_svg]:text-primary">
              <CheckCircle2 className="h-5 w-5" aria-hidden />
              {t('adminEscrows.fallbackCardTitle')}{' '}
              <span className="rounded-full bg-muted px-2.5 py-1 text-sm tracking-normal">
                {releaseFallbackItems.length}
              </span>
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t('adminEscrows.fallbackCardDescription')}
            </p>
          </header>
          <div>
            <ReleaseFundsFallback
              items={releaseFallbackItems}
              escrowsByContractId={escrowsByContractId}
              onAfterCommand={refreshAfterCommand}
            />
          </div>
        </section>
      ) : null}
    </div>
  )
}
