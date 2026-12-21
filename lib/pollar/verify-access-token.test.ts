import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { verifyPollarAccessToken } from './verify-access-token'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('verifyPollarAccessToken walletless sessions', () => {
  it('accepts a verified session without a wallet address', async () => {
    let requestBody: unknown
    globalThis.fetch = async (_input, init) => {
      requestBody = JSON.parse(String(init?.body))
      return new Response(
        JSON.stringify({
          success: true,
          code: 'SERVER_TOKEN_VERIFIED',
          content: { userId: 'pollar-user-1', network: 'testnet', wallet: null },
        }),
        { status: 200 },
      )
    }

    const result = await verifyPollarAccessToken({
      accessToken: 'verified-token',
      network: 'testnet',
      publishableApiKey: 'public-key',
      secretApiKey: 'secret-key',
    })

    assert.deepEqual(requestBody, { token: 'verified-token' })
    assert.deepEqual(result, { ok: true, userId: 'pollar-user-1', walletAddress: undefined,
      email: undefined, firstName: undefined, lastName: undefined })
  })

  it('still rejects a supplied address that does not match the verified session', async () => {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          success: true,
          code: 'SERVER_TOKEN_VERIFIED',
          content: {
            userId: 'pollar-user-1',
            network: 'testnet',
            wallet: { address: 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF' },
          },
        }),
        { status: 200 },
      )

    const result = await verifyPollarAccessToken({
      accessToken: 'verified-token',
      publicKey: 'GBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWHF',
      network: 'testnet',
      publishableApiKey: 'public-key',
      secretApiKey: 'secret-key',
    })

    assert.deepEqual(result, {
      ok: false,
      status: 401,
      message: 'Wallet address does not match Pollar session',
    })
  })
})