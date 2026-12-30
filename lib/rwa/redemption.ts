import { Address, rpc, scValToNative, StrKey, TransactionBuilder } from '@stellar/stellar-sdk'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { RwaConfig } from './config'
import { RwaError, RWA_ERROR_CODES as codes } from './errors'
import { loadDealServicingSchedule, redeemPosition } from './position-servicing'

type ExpectedRelease = {
  escrow: string
  sac: string
  receiver: string
  netAtomic: string
  milestoneIndex: number
}

/** Check the invoked milestone and its actual transfer in the same successful envelope. */
export function verifyRelease(
  receipt: Pick<rpc.Api.GetSuccessfulTransactionResponse, 'envelopeXdr' | 'events'>,
  passphrase: string,
  expected: ExpectedRelease,
): string {
  const envelope = TransactionBuilder.fromXDR(receipt.envelopeXdr, passphrase)
  const tx = 'innerTransaction' in envelope ? envelope.innerTransaction : envelope
  const op = tx.operations[0]
  if (tx.operations.length !== 1 || op.type !== 'invokeHostFunction' ||
      op.func.switch().name !== 'hostFunctionTypeInvokeContract') {
    throw new RwaError(codes.RECEIPT_MISMATCH, 'Expected a single escrow invocation')
  }
  const call = op.func.invokeContract()
  // The V1 Testnet ABI also takes a fee address before the milestone index.
  const index = call.args().at(-1)
  if (Address.fromScAddress(call.contractAddress()).toString() !== expected.escrow ||
      call.functionName().toString() !== 'release_milestone_funds' ||
      index?.switch().name !== 'scvU32' || index.u32() !== expected.milestoneIndex) {
    throw new RwaError(codes.RECEIPT_MISMATCH, 'Wrong escrow or release milestone')
  }

  const events = receipt.events.contractEventsXdr.flat()
  const transfer = events.findIndex(event => {
    const contract = event.contractId()
    if (!Buffer.isBuffer(contract) || StrKey.encodeContract(contract) !== expected.sac) return false
    const body = event.body().v0()
    const [name, from, to] = body.topics().map(scValToNative)
    return name === 'transfer' && from === expected.escrow && to === expected.receiver &&
      body.data().switch().name === 'scvI128' && scValToNative(body.data()) === BigInt(expected.netAtomic)
  })
  if (transfer < 0) {
    throw new RwaError(codes.RECEIPT_MISMATCH, 'No matching USDC payout to the funded wallet')
  }
  return `transfer:${transfer}`
}

export async function confirmRedemption(
  supabase: SupabaseClient,
  config: RwaConfig,
  input: { positionId: string; amountAtomic: string; txHash: string },
): Promise<string> {
  const { data: position, error } = await supabase.from('rwa_investor_positions')
    .select('credit_asset_id').eq('id', input.positionId).maybeSingle()
  if (error) throw error
  if (!position) throw new RwaError(codes.POSITION_MISMATCH, 'Unknown position')
  const { data: pool, error: poolError } = await supabase.from('rwa_assets')
    .select('deal_id, network, registry_contract_id, token_contract_id, lifecycle')
    .eq('credit_asset_id', position.credit_asset_id).maybeSingle()
  if (poolError) throw poolError
  if (!pool?.deal_id || pool.lifecycle !== 'settled' || pool.network !== config.network ||
      pool.registry_contract_id !== config.registryContractId ||
      !config.usdcSacAddress || pool.token_contract_id !== config.usdcSacAddress) {
    throw new RwaError(codes.WRONG_ASSET, 'Expected a settled supplier pool on the configured network')
  }
  const [{ data: deal, error: dealError }, schedule] = await Promise.all([
    supabase.from('deals').select('escrow_contract_address, delivered_at').eq('id', pool.deal_id).single(),
    loadDealServicingSchedule(supabase, pool.deal_id),
  ])
  if (dealError) throw dealError
  const milestone = schedule?.milestones.find(m => m.positionId === input.positionId)
  if (!deal?.delivered_at || !deal.escrow_contract_address || !milestone || milestone.netAtomic !== input.amountAtomic) {
    throw new RwaError(codes.POSITION_MISMATCH, 'Expected the delivered deal and exact position entitlement')
  }

  const server = new rpc.Server(config.rpcUrl)
  const txHash = input.txHash.toLowerCase()
  const [network, receipt] = await Promise.all([server.getNetwork(), server.getTransaction(txHash)])
  if (network.passphrase !== config.networkPassphrase) {
    throw new RwaError(codes.WRONG_NETWORK, 'Unexpected Stellar network')
  }
  if (receipt.status === 'NOT_FOUND') throw new RwaError(codes.TRANSACTION_NOT_FOUND, 'Release not found')
  if (receipt.status !== 'SUCCESS') throw new RwaError(codes.TRANSACTION_FAILED, 'Release failed')
  const operationId = verifyRelease(receipt, config.networkPassphrase, {
    escrow: deal.escrow_contract_address,
    sac: config.usdcSacAddress,
    receiver: milestone.receiver,
    milestoneIndex: milestone.milestoneIndex,
    netAtomic: milestone.netAtomic,
  })
  return redeemPosition(supabase, {
    positionId: input.positionId,
    amountAtomic: milestone.netAtomic,
    txHash,
    operationId,
    network: config.network,
    registryContract: pool.registry_contract_id,
    ledger: receipt.ledger,
  })
}
