import {
  Address,
  BASE_FEE,
  Contract,
  rpc,
  scValToBigInt,
  TransactionBuilder,
} from '@stellar/stellar-sdk'
import { getDefindexAssetDecimals } from '@/lib/defindex/config'
import { isLikelyStellarAccountId, isLikelyStellarContractId } from '@/lib/defindex/stellar-address'
import { rawToDisplayAmount } from '@/lib/defindex/amounts'
import { getStellarNetworkConfig, type StellarNetwork } from '@/lib/stellar/network-config'

export type SacTokenBalanceResult = {
  rawBalance: string
  displayBalance: number
  decimals: number
  assetContract: string
  account: string
}

export type SacTokenBalanceErrorKind =
  | 'account_unavailable'
  | 'rpc_failure'
  | 'simulation_failure'
  | 'unexpected_result'

export class SacTokenBalanceError extends Error {
  readonly code: Uppercase<SacTokenBalanceErrorKind>
  readonly kind: SacTokenBalanceErrorKind
  readonly httpStatus: 404 | 429 | 502

  constructor(kind: SacTokenBalanceErrorKind, httpStatus: 404 | 429 | 502, message: string) {
    super(message)
    this.name = 'SacTokenBalanceError'
    this.kind = kind
    this.code = kind.toUpperCase() as Uppercase<SacTokenBalanceErrorKind>
    this.httpStatus = httpStatus
  }
}

export type SacBalanceRpcClient = Pick<rpc.Server, 'getAccount' | 'simulateTransaction'>
export type SacTokenBalanceOptions = { rpcServer?: SacBalanceRpcClient }

const rpcServers = new Map<StellarNetwork, rpc.Server>()

function getNetworkRpcServer(network: StellarNetwork): rpc.Server {
  const existing = rpcServers.get(network)
  if (existing) return existing

  const server = new rpc.Server(getStellarNetworkConfig(network).rpcUrl)
  rpcServers.set(network, server)
  return server
}

function errorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined
  const candidate = error as { status?: unknown; response?: { status?: unknown } }
  const status = candidate.status ?? candidate.response?.status
  return typeof status === 'number' ? status : undefined
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function isMissingAccount(error: unknown): boolean {
  const status = errorStatus(error)
  if (status === 404) return true
  return /account.{0,40}(not found|does not exist|missing)|(not found|does not exist).{0,40}account/i.test(
    errorMessage(error),
  )
}

function isUnavailableSimulation(error: string): boolean {
  return /account|trustline|unfunded|unauthorized/i.test(error)
}

function rpcFailure(error: unknown): SacTokenBalanceError {
  const status = errorStatus(error)
  const httpStatus = status === 429 ? 429 : 502
  return new SacTokenBalanceError(
    'rpc_failure',
    httpStatus,
    httpStatus === 429
      ? 'The Stellar provider rate-limited the balance read.'
      : 'The Stellar provider could not complete the balance read.',
  )
}

/** Read SAC token balance via Soroban RPC simulation (`balance` on the asset contract). */
export async function getSacTokenBalance(
  ownerAddress: string,
  assetContract: string,
  network: StellarNetwork,
  decimals = getDefindexAssetDecimals(),
  options: SacTokenBalanceOptions = {},
): Promise<SacTokenBalanceResult> {
  if (!isLikelyStellarAccountId(ownerAddress)) {
    throw new Error('Invalid Stellar account.')
  }
  if (!isLikelyStellarContractId(assetContract)) {
    throw new Error('Invalid asset contract address.')
  }

  const { networkPassphrase } = getStellarNetworkConfig(network)
  const rpcServer = options.rpcServer ?? getNetworkRpcServer(network)
  let account
  try {
    account = await rpcServer.getAccount(ownerAddress)
  } catch (error) {
    if (isMissingAccount(error)) {
      throw new SacTokenBalanceError(
        'account_unavailable',
        404,
        'The Stellar account is not available on this network.',
      )
    }
    throw rpcFailure(error)
  }
  const contract = new Contract(assetContract)
  const operation = contract.call('balance', new Address(ownerAddress).toScVal())

  const transaction = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase,
  })
    .addOperation(operation)
    .setTimeout(180)
    .build()

  let simulated
  try {
    simulated = await rpcServer.simulateTransaction(transaction)
  } catch (error) {
    throw rpcFailure(error)
  }
  if (rpc.Api.isSimulationError(simulated)) {
    const failure = simulated.error
    if (isUnavailableSimulation(failure)) {
      throw new SacTokenBalanceError(
        'account_unavailable',
        404,
        'The Stellar account is not ready to read this SAC balance.',
      )
    }
    throw new SacTokenBalanceError(
      'simulation_failure',
      502,
      'The SAC contract rejected the balance read.',
    )
  }

  const retval = simulated.result?.retval
  if (!retval) {
    throw new SacTokenBalanceError(
      'unexpected_result',
      502,
      'The Stellar provider returned no balance value.',
    )
  }

  let rawBalance: string
  try {
    rawBalance = scValToBigInt(retval).toString()
  } catch {
    throw new SacTokenBalanceError(
      'unexpected_result',
      502,
      'The Stellar provider returned an invalid balance value.',
    )
  }
  const displayBalance = rawToDisplayAmount(rawBalance, decimals)

  return {
    rawBalance,
    displayBalance,
    decimals,
    assetContract,
    account: ownerAddress,
  }
}
