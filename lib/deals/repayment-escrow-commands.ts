import { syncDealFromIndexer } from '@/lib/deals/repayment-escrow-reconcile'
import {
  buildApprovePayload,
  buildFundPayload,
  buildReleasePayload,
  buildResolveDisputePayload,
  buildStartDisputePayload,
  contractIdFromSendResult,
  planAddMilestone,
  rolesFromIndexerEscrow,
  planRepaymentDeploy,
  repaymentDueAtIso,
  requireUnsigned,
  sendFailureMessage,
} from '@/lib/deals/repayment-escrow-payloads'
import type {
  AddMilestoneParams,
  DealRepository,
  DeployRepaymentParams,
  DisputeMilestoneParams,
  EscrowBuilder,
  FundRepaymentParams,
  IndexerPort,
  ReleaseMilestoneParams,
  RepaymentEscrowConfig,
  ResolveDisputeParams,
  SyncDealFromIndexerOptions,
  TxTransport,
} from '@/lib/deals/repayment-escrow-types'
import { planPositionPayoutDeploy } from '@/lib/trustless/repayment-position-payout-deploy'
import {
  DEFAULT_REPAYMENT_RETRY_POLICY,
  type RetryPolicy,
  type WaitFn,
} from '@/lib/deals/repayment-retry'

// RPC can lag Trustless Work. Retry only the idempotent receipt lookup,
// never the signed release or approval.
export async function confirmPositionRelease(
  receipt: { positionId: string; amountAtomic: string; txHash: string },
  wait: WaitFn,
  post: (url: string, init: RequestInit) => Promise<Response> = fetch,
) {
  const body = JSON.stringify(receipt)
  for (const delay of [0, 1500, 3000, 6000]) {
    if (delay) await wait(delay)
    const response = await post('/api/rwa/repayment/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    }).catch(() => null)
    if (response?.ok) return
    if (response && response.status < 500 && ![404, 429].includes(response.status)) break
  }
  throw new Error(`Release submitted. Reconcile transaction ${receipt.txHash} before retrying.`)
}

export type RepaymentEscrowCommandDeps = {
  builder: EscrowBuilder
  transport: TxTransport
  indexer: IndexerPort
  deals: DealRepository
  config: RepaymentEscrowConfig
  wait: WaitFn
  retry?: RetryPolicy
  now?: () => Date
}

export function createRepaymentEscrowCommands(deps: RepaymentEscrowCommandDeps) {
  const policy = deps.retry ?? DEFAULT_REPAYMENT_RETRY_POLICY
  const now = deps.now ?? (() => new Date())

  const sync = (
    dealId: string,
    contractId: string,
    extras?: Record<string, unknown>,
    options?: SyncDealFromIndexerOptions,
  ) =>
    syncDealFromIndexer(
      deps.indexer,
      deps.deals,
      deps.wait,
      policy,
      dealId,
      contractId,
      extras,
      options,
    )

  async function afterCommand(
    delayMs: number,
    dealId: string,
    contractId: string,
  ) {
    if (delayMs > 0) await deps.wait(delayMs)
    await sync(dealId, contractId)
  }

  async function confirmDeployedContract(
    unsigned: string,
    engagementId: string,
    params: DeployRepaymentParams,
  ): Promise<string> {
    let contractId: string | undefined

    if (params.provider === 'pollar') {
      await deps.transport.signAndSend(
        unsigned,
        params.adminAddress,
        params.provider,
      )
      const { attempts, delayMs } = policy.pollarContractLookup
      for (let attempt = 0; attempt < attempts; attempt++) {
        if (attempt > 0) await deps.wait(delayMs)
        try {
          const escrows = await deps.indexer.getBySigner(params.adminAddress)
          const match = escrows.find(
            (e) => e.engagementId === engagementId,
          )
          if (match?.contractId) {
            contractId = match.contractId
            break
          }
        } catch {
          // Indexer lag — retry
        }
      }
    } else {
      const txResult = await deps.transport.signAndSend(
        unsigned,
        params.adminAddress,
        params.provider,
      )
      if (txResult && txResult.status !== 'SUCCESS') {
        throw new Error(sendFailureMessage(txResult))
      }
      contractId = contractIdFromSendResult(txResult)
    }

    if (!contractId) {
      throw new Error('Repayment escrow contract ID was not confirmed')
    }
    return contractId
  }

  async function deployRepaymentEscrow(
    params: DeployRepaymentParams,
  ): Promise<{ contractId: string }> {
    if (!deps.config.trustline.address) {
      throw new Error('USDC trustline not configured')
    }

    let planned: ReturnType<typeof planRepaymentDeploy> | ReturnType<typeof planPositionPayoutDeploy>

    if (params.payoutSchedule) {
      if (!params.productName) {
        throw new Error('Missing required fields for payout deploy: productName')
      }
      planned = planPositionPayoutDeploy({
        schedule: params.payoutSchedule,
        dealId: params.dealId,
        productName: params.productName,
        signer: params.adminAddress,
        roles: deps.config.roles(params.adminAddress),
        trustline: deps.config.trustline,
      })
    } else {
      if (params.draft) {
        throw new Error('deployRepaymentEscrow called with draft — use draft-specific flow')
      }
      if (
        params.principal == null ||
        params.aprPercent == null ||
        params.termDays == null ||
        !params.productName
      ) {
        throw new Error(
          'Missing required fields for deploy without draft: principal, aprPercent, termDays, productName',
        )
      }

      const investor =
        params.investorAddress?.trim() ||
        (await deps.deals.resolveInvestorWallet(params.dealId))
      if (!investor) {
        throw new Error('Investor wallet address is required')
      }

      planned = planRepaymentDeploy({
        params,
        investorAddress: investor,
        roles: deps.config.roles(params.adminAddress),
        trustline: deps.config.trustline,
      })
    }

    const deployResponse = await deps.builder.initialize(
      planned.payload,
      'multi-release',
    )
    const unsigned = requireUnsigned(
      deployResponse,
      'Failed to create repayment escrow transaction',
    )
    const contractId = await confirmDeployedContract(
      unsigned,
      planned.engagementId,
      params,
    )

    const existingDueAt = await deps.deals.getRepaymentDueAt(params.dealId)
    const updates: Record<string, unknown> = {
      escrow_id: planned.engagementId,
      escrow_contract_address: contractId,
      escrow_status: 'initialized',
      repayment_status: 'escrow_initialized',
      repayment_total_amount: planned.totalGrossed,
      repayment_milestones: planned.initialMilestones,
    }
    if (!existingDueAt && params.termDays != null) {
      updates.repayment_due_at = repaymentDueAtIso(params.termDays, now())
    }
    await deps.deals.updateDeal(params.dealId, updates)

    return { contractId }
  }

  async function fundRepaymentEscrow(params: FundRepaymentParams) {
    const payload = buildFundPayload(params)
    const fundResponse = await deps.builder.fund(payload, 'multi-release')
    const unsigned = requireUnsigned(
      fundResponse,
      'Failed to build repayment fund transaction',
    )
    await deps.transport.signAndSend(
      unsigned,
      params.pymeAddress,
      params.provider,
    )
    await afterCommand(policy.afterCommandMs.fund, params.dealId, params.contractId)
  }

  async function approveRepaymentMilestone(params: ReleaseMilestoneParams) {
    const approveResponse = await deps.builder.approveMilestone(
      buildApprovePayload(params),
      'multi-release',
    )
    const unsigned = requireUnsigned(
      approveResponse,
      'Failed to build approve transaction',
    )
    await deps.transport.signAndSend(
      unsigned,
      params.releaseSigner,
      params.provider,
    )
    await afterCommand(
      policy.afterCommandMs.approve,
      params.dealId,
      params.contractId,
    )
  }

  async function releaseRepaymentMilestone(params: ReleaseMilestoneParams, approve = false) {
    const snapshot = await deps.deals.getRepaymentSnapshot(params.dealId)
    const milestone = snapshot.milestones.find(m => m.index === params.milestoneIndex)
    if (snapshot.rwa && (params.provider !== 'stellar-wallets-kit' ||
        snapshot.contractId !== params.contractId || !milestone?.positionId ||
        !milestone.netAtomic || milestone.released)) {
      throw new Error('Expected an open position and its original escrow with an external wallet')
    }
    if (approve) {
      const response = await deps.builder.approveMilestone(buildApprovePayload(params), 'multi-release')
      await deps.transport.signAndSend(
        requireUnsigned(response, 'Failed to build approve transaction'),
        params.releaseSigner,
        params.provider,
      )
    }
    const releaseResponse = await deps.builder.releaseFunds(
      buildReleasePayload(params),
      'multi-release',
    )
    const unsigned = requireUnsigned(
      releaseResponse,
      'Failed to build release transaction',
    )
    const sent = await deps.transport.signAndSend(
      unsigned,
      params.releaseSigner,
      params.provider,
    )
    const txHash = sent?.hash ?? sent?.transactionHash
    if (snapshot.rwa) {
      if (!txHash) throw new Error('Missing release receipt. Reconcile before retrying.')
      await confirmPositionRelease({
        positionId: milestone!.positionId!,
        amountAtomic: milestone!.netAtomic!,
        txHash,
      }, deps.wait)
    }
    await afterCommand(
      approve ? policy.afterCommandMs.approveAndRelease : policy.afterCommandMs.release,
      params.dealId,
      params.contractId,
    )
    return { txHash: txHash ?? null }
  }

  async function approveAndReleaseMilestone(params: ReleaseMilestoneParams) {
    await releaseRepaymentMilestone(params, true)
  }

  async function addRepaymentMilestone(params: AddMilestoneParams) {
    const escrow = await deps.indexer.getByContractId(params.contractId)
    if (!escrow) throw new Error('Escrow not found in indexer')

    const { total: totalGrossed, rwa } = await deps.deals.getRepaymentSnapshot(params.dealId)
    if (rwa) throw new Error('The position schedule is frozen')
    const investor =
      params.investorAddress?.trim() ||
      (await deps.deals.resolveInvestorWallet(params.dealId))
    if (!investor) {
      throw new Error('Investor wallet address is required')
    }

    const { updatePayload } = planAddMilestone({
      params,
      escrow,
      totalGrossed,
      investorAddress: investor,
      roles: rolesFromIndexerEscrow(escrow) ?? deps.config.roles(params.adminAddress),
    })

    const updateResponse = await deps.builder.updateEscrow(
      updatePayload,
      'multi-release',
    )
    const unsigned = requireUnsigned(
      updateResponse,
      'Failed to build update escrow transaction',
    )
    await deps.transport.signAndSend(
      unsigned,
      params.adminAddress,
      params.provider,
    )
    await afterCommand(
      policy.afterCommandMs.addMilestone,
      params.dealId,
      params.contractId,
    )
  }

  async function startRepaymentDispute(params: DisputeMilestoneParams) {
    const response = await deps.builder.startDispute(
      buildStartDisputePayload(params),
      'multi-release',
    )
    const unsigned = requireUnsigned(
      response,
      'Failed to build start-dispute transaction',
    )
    await deps.transport.signAndSend(unsigned, params.signer, params.provider)
    await afterCommand(
      policy.afterCommandMs.dispute,
      params.dealId,
      params.contractId,
    )
  }

  async function resolveRepaymentDispute(params: ResolveDisputeParams) {
    const response = await deps.builder.resolveDispute(
      buildResolveDisputePayload(params),
      'multi-release',
    )
    const unsigned = requireUnsigned(
      response,
      'Failed to build resolve-dispute transaction',
    )
    await deps.transport.signAndSend(
      unsigned,
      params.disputeResolver,
      params.provider,
    )
    await afterCommand(
      policy.afterCommandMs.resolveDispute,
      params.dealId,
      params.contractId,
    )
  }

  return {
    deployRepaymentEscrow,
    fundRepaymentEscrow,
    approveRepaymentMilestone,
    releaseRepaymentMilestone,
    approveAndReleaseMilestone,
    addRepaymentMilestone,
    startRepaymentDispute,
    resolveRepaymentDispute,
    syncDealFromIndexer: sync,
  }
}
