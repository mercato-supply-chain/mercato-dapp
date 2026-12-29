'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import { useGetEscrowFromIndexerByContractIds } from '@trustless-work/escrow/hooks'
import type { GetEscrowsFromIndexerResponse } from '@trustless-work/escrow'
import { useWallet } from '@/hooks/use-wallet'
import { useRepaymentEscrow } from '@/hooks/use-repayment-escrow'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  AdminMilestone,
  matchesMilestone,
  MilestoneSearch,
} from '@/components/dashboard/admin/admin-milestone'
import { Separator } from '@/components/ui/separator'
import { Wallet, CheckCircle2, ExternalLink, FileText, RefreshCw, Scale } from 'lucide-react'
import type { PendingApprovalItem } from '@/lib/admin/types'
import {
  isMilestoneReleased,
  isMilestoneApproved,
  isMilestoneDisputed,
  canReleaseMilestoneInOrder,
} from '@/lib/admin/milestone-flags'
import { useI18n } from '@/lib/i18n/provider'
import { AdminResolveDisputeDialog, type ResolveDisputeTarget } from './admin-resolve-dispute-dialog'
import { AddMilestoneReviewDialog } from '@/components/admin/repayment-escrow/add-milestone-review-dialog'
import { ApproveMilestoneReviewDialog } from '@/components/admin/repayment-escrow/approve-milestone-review-dialog'
import { ReleaseMilestoneReviewDialog } from '@/components/admin/repayment-escrow/release-milestone-review-dialog'
import {
  useRepaymentCommandRefresh,
  type AfterRepaymentCommand,
} from '@/hooks/use-repayment-command-refresh'

interface PendingApprovalsProps {
  items: PendingApprovalItem[]
  /** When provided (from AdminEscrowsProvider), skip internal fetch to avoid duplicate API calls */
  escrowsByContractId?: Map<string, GetEscrowsFromIndexerResponse>
  onAfterCommand?: AfterRepaymentCommand
}

export function PendingApprovals({
  items,
  escrowsByContractId: escrowsFromParent,
  onAfterCommand,
}: PendingApprovalsProps) {
  const { t } = useI18n()
  const { refreshAfterCommand } = useRepaymentCommandRefresh()
  const completeCommand = onAfterCommand ?? refreshAfterCommand
  const [query, setQuery] = useState('')
  const visible = items.length > 1 ? items.filter((item) => matchesMilestone(item, query)) : items
  const [resyncingId, setResyncingId] = useState<string | null>(null)
  const [disputeTarget, setDisputeTarget] = useState<ResolveDisputeTarget | null>(null)
  const [localEscrows, setLocalEscrows] = useState<Map<string, GetEscrowsFromIndexerResponse>>(new Map())
  const { getEscrowByContractIds } = useGetEscrowFromIndexerByContractIds()
  const {
    approveRepaymentMilestone,
    releaseRepaymentMilestone,
    addRepaymentMilestone,
    startRepaymentDispute,
    syncDealFromIndexer,
    isWorking,
  } = useRepaymentEscrow()
  const { walletInfo, isConnected, handleConnect, provider } = useWallet()
  const [disputingId, setDisputingId] = useState<string | null>(null)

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
        setLocalEscrows(map)
      })
      .catch(() => setLocalEscrows(new Map()))
    return () => {
      cancelled = true
    }
  }, [contractIdsKey, escrowsFromParent])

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
      toast.success(t('adminPending.approveSuccess', { title: item?.milestoneTitle ?? '' }))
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
    try {
      const result = await releaseRepaymentMilestone({
        dealId: params.dealId,
        contractId: params.contractId,
        releaseSigner: walletInfo.address,
        milestoneIndex: params.milestoneIndex,
        provider,
      })
      if (
        item?.positionId &&
        item.netAtomic &&
        result &&
        typeof result === 'object' &&
        'txHash' in result &&
        result.txHash
      ) {
        await fetch('/api/rwa/repayment/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            positionId: item.positionId,
            amountAtomic: item.netAtomic,
            txHash: result.txHash,
            operationId: `milestone:${item.milestoneIndex}`,
          }),
        })
      }
      toast.success(t('adminPending.releaseSuccess', { title: item?.milestoneTitle ?? '' }))
      await completeCommand()
    } catch (err) {
      const message = err instanceof Error ? err.message : t('adminPending.releaseFail')
      console.error('Release funds error:', err)
      toast.error(message)
    }
  }

  const handleResync = async (item: PendingApprovalItem) => {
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

  const handleStartDispute = async (item: PendingApprovalItem) => {
    if (!walletInfo?.address) {
      toast.error(t('adminPending.connectWallet'))
      return
    }
    if (!item.escrowContractAddress) {
      toast.error(t('adminPending.noEscrow'))
      return
    }
    setDisputingId(item.milestoneId)
    try {
      await startRepaymentDispute({
        dealId: item.dealId,
        contractId: item.escrowContractAddress,
        signer: walletInfo.address,
        milestoneIndex: item.milestoneIndex,
        provider,
      })
      toast.success(t('adminDispute.startSuccess', { title: item.milestoneTitle }))
      await completeCommand()
    } catch (err) {
      console.error(err)
      toast.error(err instanceof Error ? err.message : t('adminDispute.startFail'))
    } finally {
      setDisputingId(null)
    }
  }

  const handleAddMilestone = async (
    item: PendingApprovalItem,
    params: { description: string; amount: number; receiver: string },
  ) => {
    if (!walletInfo?.address || !item.escrowContractAddress) return
    try {
      await addRepaymentMilestone({
        dealId: item.dealId,
        contractId: item.escrowContractAddress,
        adminAddress: walletInfo.address,
        amount: params.amount,
        description: params.description,
        investorAddress: params.receiver,
        provider,
      })
      toast.success(t('dealDetail.repaymentMilestoneAdded'))
      await completeCommand()
    } catch (err) {
      console.error(err)
      toast.error(err instanceof Error ? err.message : t('dealDetail.repaymentAddMilestoneFail'))
      throw err
    }
  }

  // The wallet that creates the escrow is also the dispute resolver.
  // Trustless Work rejects a dispute opened by that address.
  const canPlatformOpenDispute = false

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{t('adminPending.emptyPendingList')}</p>
  }

  return (
    <div className="admin-queue space-y-4">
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
        const showAdd =
          (item.remainingToSchedule ?? 0) > 0.01 &&
          (item.repaymentStatus === 'partially_released' ||
            alreadyReleased ||
            item.repaymentStatus === 'ready_to_release')

        return (
          <article
            id={item.milestoneId}
            key={item.milestoneId}
            className="scroll-mt-24 space-y-4 rounded-2xl border bg-card p-4 target:ring-2 target:ring-primary sm:p-6"
          >
            <AdminMilestone item={item} escrow={escrow} />
            {(item.proofNotes || item.proofDocumentUrl) && (
              <>
                <Separator />
                <div className="flex items-start gap-2 text-sm">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0">
                    {item.proofNotes && (
                      <p className="break-words text-muted-foreground">{item.proofNotes}</p>
                    )}
                    {item.proofDocumentUrl && (
                      <a
                        href={item.proofDocumentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-accent hover:underline"
                      >
                        {t('adminPending.viewDocument')} <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                    )}
                  </div>
                </div>
              </>
            )}

            {showAdd && isConnected && walletInfo?.address ? (
              <AddMilestoneReviewDialog
                item={item}
                escrow={escrow}
                signerAddress={walletInfo.address}
                onSubmit={(params) => handleAddMilestone(item, params)}
                triggerDisabled={isWorking}
              />
            ) : showAdd ? (
              <p className="text-xs text-muted-foreground">{t('adminPending.connectWallet')}</p>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
              {!isConnected ? (
                <Button type="button" onClick={handleConnect} size="sm">
                  <Wallet className="mr-2 h-4 w-4" aria-hidden />
                  {t('adminPending.connectWalletShort')}
                </Button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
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
                  ) : canPlatformOpenDispute ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={disputingId === item.milestoneId || alreadyReleased || isWorking}
                      onClick={() => handleStartDispute(item)}
                      title={t('adminDispute.startTooltip')}
                    >
                      <Scale className="mr-2 h-4 w-4" aria-hidden />
                      {disputingId === item.milestoneId
                        ? t('adminDispute.starting')
                        : t('adminDispute.startCta')}
                    </Button>
                  ) : null}
                  {walletInfo?.address ? (
                    <>
                      <ApproveMilestoneReviewDialog
                        item={item}
                        escrow={escrow}
                        signerAddress={walletInfo.address}
                        onApprove={handleApproveOnly}
                        triggerDisabled={
                          alreadyReleased ||
                          alreadyApproved ||
                          isDisputed ||
                          !canReleaseInOrder ||
                          isWorking
                        }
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
                        <FileText className="mr-2 h-4 w-4" aria-hidden /> {t('adminPending.approveBtn')}
                      </Button>
                      <Button type="button" size="sm" disabled>
                        <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden />{' '}
                        {t('adminPending.releaseShort')}
                      </Button>
                    </>
                  )}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={resyncingId === item.dealId || isWorking}
                  onClick={() => handleResync(item)}
                >
                  <RefreshCw
                    className={`mr-1 h-3.5 w-3.5 ${resyncingId === item.dealId ? 'animate-spin' : ''}`}
                    aria-hidden
                  />
                  {resyncingId === item.dealId
                    ? t('adminPending.resyncing')
                    : t('adminPending.resyncBtn')}
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/deals/${item.dealId}`}>
                    {t('adminPending.viewDeal')}{' '}
                    <ExternalLink className="ml-1 h-3.5 w-3.5 opacity-70" aria-hidden />
                  </Link>
                </Button>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}
