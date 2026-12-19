import { describe, expect, test } from 'bun:test'
import { Account, Keypair, StrKey, nativeToScVal, rpc } from '@stellar/stellar-sdk'
import {
  getSacTokenBalance,
  type SacBalanceRpcClient,
  SacTokenBalanceError,
} from '@/lib/stellar/sac-token-balance'

const owner = Keypair.random().publicKey()
const assetContract = StrKey.encodeContract(Keypair.random().rawPublicKey())
const account = new Account(owner, '1')
type SimulationResponse = Awaited<ReturnType<rpc.Server['simulateTransaction']>>

class FixtureRpc implements SacBalanceRpcClient {
  accountCalls = 0
  simulationCalls = 0

  constructor(
    private readonly response: SimulationResponse,
    private readonly accountFailure?: Error,
  ) {}

  async getAccount() {
    this.accountCalls += 1
    if (this.accountFailure) throw this.accountFailure
    return account
  }

  async simulateTransaction() {
    this.simulationCalls += 1
    return this.response
  }
}

function simulationWithBalance(raw: bigint): SimulationResponse {
  return {
    result: { retval: nativeToScVal(raw) },
  } as SimulationResponse
}

function simulationError(message: string): SimulationResponse {
  return { error: message } as SimulationResponse
}

async function readWith(response: SimulationResponse, rpcClient = new FixtureRpc(response)) {
  const result = await getSacTokenBalance(owner, assetContract, 'testnet', 2, {
    rpcServer: rpcClient,
  })
  return { result, rpcClient }
}

describe('getSacTokenBalance', () => {
  test('returns a real zero balance without treating it as a failure', async () => {
    const { result } = await readWith(simulationWithBalance(BigInt(0)))

    expect(result.rawBalance).toBe('0')
    expect(result.displayBalance).toBe(0)
    expect(result.assetContract).toBe(assetContract)
  })

  test('returns a successful nonzero Testnet fixture with raw/display compatibility', async () => {
    const { result, rpcClient } = await readWith(simulationWithBalance(BigInt(12345)))

    expect(result.rawBalance).toBe('12345')
    expect(result.displayBalance).toBe(123.45)
    expect(rpcClient.accountCalls).toBe(1)
    expect(rpcClient.simulationCalls).toBe(1)
  })

  test('classifies an absent account separately from provider failure', async () => {
    const rpcClient = new FixtureRpc(
      simulationWithBalance(BigInt(0)),
      Object.assign(new Error('Account not found'), { status: 404 }),
    )

    await expect(
      getSacTokenBalance(owner, assetContract, 'testnet', 2, { rpcServer: rpcClient }),
    ).rejects.toMatchObject({
      kind: 'account_unavailable',
      code: 'ACCOUNT_UNAVAILABLE',
      httpStatus: 404,
    })
  })

  test('classifies an RPC timeout/rate limit without returning zero', async () => {
    const rpcClient = new FixtureRpc(
      simulationWithBalance(BigInt(0)),
      Object.assign(new Error('request timeout'), { status: 429 }),
    )

    await expect(
      getSacTokenBalance(owner, assetContract, 'testnet', 2, { rpcServer: rpcClient }),
    ).rejects.toMatchObject({ kind: 'rpc_failure', code: 'RPC_FAILURE', httpStatus: 429 })
  })

  test('classifies an unready trustline simulation separately', async () => {
    await expect(readWith(simulationError('missing trustline'))).rejects.toMatchObject({
      kind: 'account_unavailable',
      code: 'ACCOUNT_UNAVAILABLE',
      httpStatus: 404,
    })
  })

  test('does not turn contract failures or malformed results into zero', async () => {
    await expect(readWith(simulationError('HostError: Error(Contract, #7)'))).rejects.toThrow(
      SacTokenBalanceError,
    )
    await expect(readWith({ result: {} } as SimulationResponse)).rejects.toMatchObject({
      kind: 'unexpected_result',
      code: 'UNEXPECTED_RESULT',
      httpStatus: 502,
    })
  })

  test('measures repeated reads against the same injected network client', async () => {
    const rpcClient = new FixtureRpc(simulationWithBalance(BigInt(100)))

    await getSacTokenBalance(owner, assetContract, 'testnet', 2, { rpcServer: rpcClient })
    await getSacTokenBalance(owner, assetContract, 'testnet', 2, { rpcServer: rpcClient })

    expect(rpcClient.accountCalls).toBe(2)
    expect(rpcClient.simulationCalls).toBe(2)
  })
})
