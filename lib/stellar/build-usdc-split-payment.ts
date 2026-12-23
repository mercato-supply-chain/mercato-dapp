import {
  Asset,
  BASE_FEE,
  Horizon,
  Operation,
  TransactionBuilder,
} from '@stellar/stellar-sdk'
import { getAppStellarNetwork, getStellarNetworkConfig } from '@/lib/stellar/network-config'
import { platformFeeAmount } from '@/lib/deals/fees'
import { resolveClassicUsdcIssuer } from '@/lib/stellar/classic-usdc'

export function getUsdcIssuer(): string {
  return resolveClassicUsdcIssuer()
}

export function getUsdcAsset(): Asset {
  return new Asset('USDC', getUsdcIssuer())
}

export interface BuildUsdcSplitPaymentParams {
  sourceAddress: string
  supplierAddress: string
  platformAddress: string
  /** Supplier invoice / principal in USDC. */
  principal: number
}

/**
 * Build an unsigned classic Stellar transaction that pays:
 * - `principal` USDC to the supplier
 * - 1% platform fee USDC to the platform address
 */
export async function buildUsdcSplitPaymentXdr(
  params: BuildUsdcSplitPaymentParams,
): Promise<string> {
  const { sourceAddress, supplierAddress, platformAddress, principal } = params

  if (!sourceAddress?.trim()) throw new Error('Source wallet address is required')
  if (!supplierAddress?.trim()) throw new Error('Supplier wallet address is required')
  if (!platformAddress?.trim()) throw new Error('Platform address is not configured')
  if (!Number.isFinite(principal) || principal <= 0) {
    throw new Error('Principal must be a positive amount')
  }

  const fee = platformFeeAmount(principal)
  if (fee <= 0) throw new Error('Platform fee must be positive')

  const network = getAppStellarNetwork()
  const { horizonUrl, networkPassphrase } = getStellarNetworkConfig(network)
  const usdc = getUsdcAsset()
  const server = new Horizon.Server(horizonUrl)
  const account = await server.loadAccount(sourceAddress)

  const principalStr = principal.toFixed(2)
  const feeStr = fee.toFixed(2)

  const transaction = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase,
  })
    .addOperation(
      Operation.payment({
        destination: supplierAddress,
        asset: usdc,
        amount: principalStr,
      }),
    )
    .addOperation(
      Operation.payment({
        destination: platformAddress,
        asset: usdc,
        amount: feeStr,
      }),
    )
    .setTimeout(180)
    .build()

  return transaction.toXDR()
}
