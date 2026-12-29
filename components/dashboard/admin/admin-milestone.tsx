'use client'

import Link from 'next/link'
import { Building2, Search, Store } from 'lucide-react'
import type { GetEscrowsFromIndexerResponse } from '@trustless-work/escrow'
import { SupplierLogoInline } from '@/components/admin/supplier-logo-inline'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { useI18n } from '@/lib/i18n/provider'
import { formatUsdcAmount } from '@/lib/i18n/format'
import { stellarExpertContractUrl } from '@/lib/stellar/explorer'
import { truncateContractAddress } from '@/lib/defindex/vault-display'
import type { CreateEscrowItem, PendingApprovalItem, ReleaseFallbackItem } from '@/lib/admin/types'
import {
  canReleaseMilestoneInOrder,
  getMilestone,
  isMilestoneApproved,
  isMilestoneDisputed,
  isMilestoneReleased,
} from '@/lib/admin/milestone-flags'

type Milestone = PendingApprovalItem | ReleaseFallbackItem

export function matchesMilestone(item: Milestone, query: string) {
  return [
    item.dealTitle,
    item.dealProductName,
    item.milestoneTitle,
    item.escrowContractAddress,
    item.dealId,
    ...('pymeName' in item ? [item.pymeName, item.supplierName] : []),
  ].some((value) => value?.toLowerCase().includes(query.trim().toLowerCase()))
}

export function MilestoneSearch({
  query,
  onChange,
  count,
}: {
  query: string
  onChange: (query: string) => void
  count: number
}) {
  const {
    messages: { adminTools: m },
  } = useI18n()
  return (
    <>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-3.5 size-4 text-muted-foreground" />
        <Input
          type="search"
          aria-label={m.search}
          placeholder={m.search}
          value={query}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 rounded-xl pl-10 text-sm"
        />
      </div>
      <span
        role="status"
        className={count ? 'sr-only' : 'block py-6 text-center text-sm text-muted-foreground'}
      >
        {count ? count + ' ' + m.milestones : m.noResults}
      </span>
    </>
  )
}

export function EscrowParties({ item }: { item: PendingApprovalItem | CreateEscrowItem }) {
  const {
    messages: { adminTools: m },
  } = useI18n()
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
      <span className="flex min-w-0 items-center gap-2">
        <Building2 className="size-4 shrink-0" />
        <span>
          {m.buyer} · {item.pymeName}
        </span>
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <SupplierLogoInline
          logoUrl={item.supplierLogoUrl}
          alt={item.supplierName}
          fallbackIcon={Store}
        />
        <span>
          {m.supplier} · {item.supplierName}
        </span>
      </div>
    </div>
  )
}

export function AdminMilestone({
  item,
  escrow,
}: {
  item: Milestone
  escrow?: GetEscrowsFromIndexerResponse
}) {
  const {
    locale,
    t,
    messages: { adminTools: m, adminPending: labels },
  } = useI18n()
  const index = item.milestoneIndex
  const released = isMilestoneReleased(escrow, index)
  const approved = isMilestoneApproved(escrow, index)
  const disputed = isMilestoneDisputed(escrow, index)
  const inOrder = canReleaseMilestoneInOrder(escrow, index)
  const status = getMilestone(escrow, index)?.status
  const queued =
    !('pymeName' in item) || ['funded', 'ready_to_release'].includes(item.repaymentStatus ?? '')
  const awaitingFunds =
    'pymeName' in item && ['funding', 'escrow_initialized'].includes(item.repaymentStatus ?? '')
  const format = (amount: number) => formatUsdcAmount(locale, amount)
  return (
    <div className="space-y-3 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-[1_1_18rem]">
          <Link
            href={'/deals/' + item.dealId}
            className="text-lg font-semibold tracking-tight hover:underline"
          >
            {item.dealProductName || item.dealTitle || t('adminPage.fallbackDeal')}
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
            <span>
              #{index + 1} · {item.milestoneTitle}
            </span>
            {disputed && <Badge variant="destructive">{t('adminDispute.disputedBadge')}</Badge>}
            {released && <Badge variant="secondary">{labels.releasedBadge}</Badge>}
            {!released && approved && <Badge variant="secondary">{labels.approvedBadge}</Badge>}
            {!released && !disputed && queued && (
              <Badge className="bg-primary/10 text-primary hover:bg-primary/10">{m.queued}</Badge>
            )}
            {!released && !disputed && awaitingFunds && <Badge variant="outline">{m.wait}</Badge>}
            {status && !released && (
              <Badge variant="outline">{t('adminPending.onChainStatus', { status })}</Badge>
            )}
          </div>
        </div>
        <div className="sm:text-right">
          <p className="text-xs text-muted-foreground">
            {m.gross} · {item.milestonePercentage}%
          </p>
          <p className="text-xl font-semibold tracking-tight text-pine tabular-nums dark:text-foreground">
            {format(item.milestoneAmount)} USDC
          </p>
        </div>
      </div>
      {'pymeName' in item ? (
        <EscrowParties item={item} />
      ) : (
        <SupplierLogoInline
          logoUrl={item.supplierLogoUrl}
          alt={labels.supplierLogoAlt}
          label={labels.supplierLogoLabel}
        />
      )}
      <dl className="flex flex-wrap gap-x-6 gap-y-3 rounded-xl bg-mist p-4 text-sm tabular-nums dark:bg-muted">
        {'dealAmount' in item && (
          <div>
            <dt className="text-xs text-muted-foreground">{m.total}</dt>
            <dd className="mt-1 font-semibold">{format(item.dealAmount)} USDC</dd>
          </div>
        )}
        <div>
          <dt className="text-xs text-muted-foreground">{m.balance}</dt>
          <dd className="mt-1 font-semibold">
            {escrow?.balance != null ? format(Number(escrow.balance)) + ' USDC' : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{m.escrow}</dt>
          <dd className="mt-1">
            <a
              className="font-mono text-xs text-primary underline underline-offset-4"
              title={item.escrowContractAddress}
              href={stellarExpertContractUrl(item.escrowContractAddress)}
              target="_blank"
              rel="noreferrer"
            >
              {truncateContractAddress(item.escrowContractAddress)}
            </a>
          </dd>
        </div>
      </dl>
      {!escrow && <p className="text-sm text-muted-foreground">{labels.indexerPending}</p>}
      {escrow && !released && !inOrder && (
        <p className="text-sm text-amber-800 dark:text-amber-200">{labels.releaseBlockedOrder}</p>
      )}
    </div>
  )
}
