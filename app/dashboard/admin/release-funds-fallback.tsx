'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import { useGetEscrowFromIndexerByContractIds } from '@trustless-work/escrow/hooks'
import type { GetEscrowsFromIndexerResponse } from '@trustless-work/escrow'
import { useWallet } from '@/hooks/use-wallet'
import { useRepaymentEscrow } from '@/hooks/use-repayment-escrow'
import { useAdminRefresh } from '@/components/dashboard/admin/admin-subnav'
import { useRepaymentCommandRefresh } from '@/hooks/use-repayment-command-refresh'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  AdminMilestone,
  matchesMilestone,
  MilestoneSearch,
} from '@/components/dashboard/admin/admin-milestone'
import { Wallet, ExternalLink, RefreshCw, Scale } from 'lucide-react'
import type { ReleaseFallbackItem } from '@/lib/admin/types'
import {
  isMilestoneReleased,
  isMilestoneApproved,
  isMilestoneDisputed,
  canReleaseMilestoneInOrder,
} from '@/lib/admin/milestone-flags'
import { useI18n } from '@/lib/i18n/provider'
import { AdminResolveDisputeDialog, type ResolveDisputeTarget } from './admin-resolve-dispute-dialog'
import { ApproveMilestoneReviewDialog } from '@/components/admin/repayment-escrow/approve-milestone-review-dialog'
import { ReleaseMilestoneReviewDialog } from '@/components/admin/repayment-escrow/release-milestone-review-dialog'

interface ReleaseFundsFallbackProps {
  items: ReleaseFallbackItem[]
  /** When provided (from AdminEscrowsProvider), skip internal fetch to avoid duplicate API calls */
  escrowsByContractId?: Map<string, GetEscrowsFromIndexerResponse>
  onAfterCommand?: () => void | Promise<void>
}

export function ReleaseFundsFallback({
  items,
  escrowsByContractId: escrowsFromParent,
  onAfterCommand,
}: ReleaseFundsFallbackProps) {
  const { t } = useI18n()
  const [indexerError, setIndexerError] = useState(false)
  const refreshEpoch = useAdminRefresh()
  const { epoch, refreshAfterCommand } = useRepaymentCommandRefresh()
  const completeCommand = onAfterCommand ?? refreshAfterCommand
  const [query, setQuery] = useState('')
  const visible = items.length > 1 ? items.filter((item) => matchesMilestone(item, query)) : items
  const [resyncingId, setResyncingId] = useState<string | null>(null)
  const [disputeTarget, setDisputeTarget] = useState<ResolveDisputeTarget | null>(null)
  const [localEscrows, setLocalEscrows] = useState<Map<string, GetEscrowsFromIndexerResponse>>(new Map())
  const { getEscrowByContractIds } = useGetEscrowFromIndexerByContractIds()
  const { approveRepaymentMilestone, releaseRepaymentMilestone, syncDealFromIndexer, isWorking } =
    useRepaymentEscrow()
  const { walletInfo, isConnected, handleConnect, provider } = useWallet()

  const escrowsByContractId = escrowsFromParent ?? localEscrows

  const contractIds = useMemo(
    () => [...new Set(items.map((i) => i.escrowContractAddress).filter(Boolean))],
    [items],
  )
  const contractIdsKey = useMemo(
    () => (contractIds.length ? contractIds.slice().sort().join(',') : ''),
    [contractIds],
  )
  const getEscrowRef = useRef(getEscrowByContractIds)
  getEscrowRef.current = getEscrowByContractIds

  useEffect(() => {
    if (escrowsFromParent !== undefined) return
    if (!contractIdsKey) {
      setLocalEscrows(new Map())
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
        setLocalEscrows(map)
      })
      .catch(() => {
        if (cancelled) return
        setIndexerError(true)
        setLocalEscrows(new Map())
      })
    return () => {
      cancelled = true
    }
  }, [contractIdsKey, escrowsFromParent, epoch, refreshEpoch])

  const handleApproveOnly = async (params: {
    dealId: string
    contractId: string
    milestoneIndex: number
  }) => {
    if (!walletInfo?.address) {
      toast.error(t('adminPending.connectWallet'))
      return
    }
    if (!params.contractId) {
      toast.error(t('adminPending.noEscrow'))
      return
    }
    const item = items.find(
      (i) =>
        i.dealId === params.dealId &&
        i.escrowContractAddress === params.contractId &&
        i.milestoneIndex === params.milestoneIndex,
    )
    try {
      await approveRepaymentMilestone({
        dealId: params.dealId,
        contractId: params.contractId,
        releaseSigner: walletInfo.address,
        milestoneIndex: params.milestoneIndex,
        provider,
      })
      toast.success(t('adminPending.approveSuccessShort', { title: item?.milestoneTitle ?? '' }))
      await completeCommand()
    } catch (err) {
      const message = err instanceof Error ? err.message : t('adminPending.approveFail')
      console.error('Approve milestone error:', err)
      toast.error(message)
    }
  }

  const handleReleaseOnly = async (params: {
    dealId: string
    contractId: string
    milestoneIndex: number
  }) => {
    if (!walletInfo?.address) {
      toast.error(t('adminPending.releaseConnect'))
      return
    }
    if (!params.contractId) {
      toast.error(t('adminPending.noEscrow'))
      return
    }
    const item = items.find(
      (i) =>
        i.dealId === params.dealId &&
        i.escrowContractAddress === params.contractId &&
        i.milestoneIndex === params.milestoneIndex,
    )
    const escrow = escrowsByContractId.get(params.contractId)
    if (!canReleaseMilestoneInOrder(escrow, params.milestoneIndex)) {
      toast.error(t('adminPending.releaseBlockedOrder'))
      return
    }
    try {
      await releaseRepaymentMilestone({
        dealId: params.dealId,
        contractId: params.contractId,
        releaseSigner: walletInfo.address,
        milestoneIndex: params.milestoneIndex,
        provider,
      })
      toast.success(t('adminPending.releaseSuccess', { title: item?.milestoneTitle ?? '' }))
      await completeCommand()
    } catch (err) {
      const message = err instanceof Error ? err.message : t('adminPending.releaseFail')
      console.error('Release funds error:', err)
      toast.error(message)
    }
  }

  const handleResync = async (item: ReleaseFallbackItem) => {
    // Sync is read-only reconciliation from the indexer; it does not mutate
    // on-chain state or require signing, so it is intentionally excluded from
    // the review/audit flow required for add/approve/release actions per
    // issue #163 §10-13.
    if (!item.escrowContractAddress) return
    setResyncingId(item.dealId)
    try {
      await syncDealFromIndexer(item.dealId, item.escrowContractAddress)
      toast.success(t('adminPending.resyncSuccess'))
      await completeCommand()
    } catch (err) {
      console.error(err)
      toast.error(err instanceof Error ? err.message : t('adminPending.resyncFail'))
    } finally {
      setResyncingId(null)
    }
  }

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{t('adminPending.fallbackEmpty')}</p>
  }

  return (
    <div className="admin-queue space-y-4">
      {indexerError && contractIdsKey && (
        <p
          role="alert"
          className="rounded-xl bg-amber-100 p-4 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-200"
        >
          {t('adminTools.indexerError')}
        </p>
      )}
      <AdminResolveDisputeDialog
        target={disputeTarget}
        open={disputeTarget != null}
        onOpenChange={(next) => {
          if (!next) setDisputeTarget(null)
        }}
        onAfterCommand={completeCommand}
      />
      {items.length > 1 && <MilestoneSearch query={query} onChange={setQuery} count={visible.length} />}
      {visible.map((item) => {
        const escrow = escrowsByContractId.get(item.escrowContractAddress)
        const alreadyReleased = isMilestoneReleased(escrow, item.milestoneIndex)
        const alreadyApproved = isMilestoneApproved(escrow, item.milestoneIndex)
        const isDisputed = isMilestoneDisputed(escrow, item.milestoneIndex)
        const canReleaseInOrder = canReleaseMilestoneInOrder(escrow, item.milestoneIndex)
        return (
          <article
            key={item.milestoneId}
            id={item.milestoneId}
            className="scroll-mt-24 space-y-4 rounded-2xl border bg-card p-4 sm:p-6"
          >
            <AdminMilestone item={item} escrow={escrow} />
            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              {!isConnected ? (
                <Button type="button" onClick={handleConnect} size="sm">
                  <Wallet className="mr-2 h-4 w-4" aria-hidden />
                  {t('adminPending.connectWalletShort')}
                </Button>
              ) : (
                <>
                  {isDisputed ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={alreadyReleased || isWorking}
                      onClick={() =>
                        setDisputeTarget({
                          dealId: item.dealId,
                          escrowContractAddress: item.escrowContractAddress,
                          milestoneId: item.milestoneId,
                          milestoneTitle: item.milestoneTitle,
                          milestoneIndex: item.milestoneIndex,
                          milestoneAmount: item.milestoneAmount,
                          pymeAddress: item.pymeAddress ?? null,
                        })
                      }
                    >
                      <Scale className="mr-2 h-4 w-4" aria-hidden />
                      {t('adminDispute.resolveCta')}
                    </Button>
                  ) : null}
                  {walletInfo?.address ? (
                    <>
                      <ApproveMilestoneReviewDialog
                        item={item}
                        escrow={escrow}
                        signerAddress={walletInfo.address}
                        onApprove={handleApproveOnly}
                        triggerDisabled={alreadyReleased || alreadyApproved || isDisputed || isWorking}
                      />
                      <ReleaseMilestoneReviewDialog
                        item={item}
                        escrow={escrow}
                        signerAddress={walletInfo.address}
                        onRelease={handleReleaseOnly}
                        triggerDisabled={
                          alreadyReleased || isDisputed || !canReleaseInOrder || isWorking
                        }
                      />
                    </>
                  ) : (
                    <>
                      <Button type="button" size="sm" variant="outline" disabled>
                        {t('adminPending.approveBtn')}
                      </Button>
                      <Button type="button" size="sm" variant="outline" disabled>
                        {t('adminPending.releaseShort')}
                      </Button>
                    </>
                  )}
                </>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="sm:ml-auto"
                disabled={resyncingId === item.dealId || isWorking}
                onClick={() => handleResync(item)}
              >
                <RefreshCw
                  className={`mr-1 h-3.5 w-3.5 ${resyncingId === item.dealId ? 'animate-spin' : ''}`}
                  aria-hidden
                />
                {t('adminPending.resyncBtn')}
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/deals/${item.dealId}`}>
                  {t('adminPending.viewDeal')}{' '}
                  <ExternalLink className="ml-1 h-3.5 w-3.5 opacity-70" aria-hidden />
                </Link>
              </Button>
            </div>
          </article>
        )
      })}
    </div>
  )
}
