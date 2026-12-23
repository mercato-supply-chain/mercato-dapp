import { afterEach, describe, expect, test } from 'bun:test'
import { Account, Asset, Horizon, Keypair, TransactionBuilder } from '@stellar/stellar-sdk'
import {
  fetchHorizonBalances,
  normalizePollarWalletBalance,
  parseWalletUsdcBalance,
} from '@/lib/mercato-wallet'
import { getStellarNetworkConfig } from '@/lib/stellar/network-config'
import {
  CLASSIC_USDC_ISSUERS,
  findClassicUsdcBalance,
  resolveClassicUsdcIssuer,
} from '@/lib/stellar/classic-usdc'
import { buildUsdcSplitPaymentXdr } from '@/lib/stellar/build-usdc-split-payment'
import type { WalletBalanceState } from '@pollar/core'

const originalEnv = {
  trustlessNetwork: process.env.NEXT_PUBLIC_TRUSTLESS_NETWORK,
  pollarNetwork: process.env.NEXT_PUBLIC_POLLAR_NETWORK,
  usdcIssuer: process.env.NEXT_PUBLIC_USDC_ISSUER,
}

afterEach(() => {
  if (originalEnv.trustlessNetwork === undefined) {
    delete process.env.NEXT_PUBLIC_TRUSTLESS_NETWORK
  } else {
    process.env.NEXT_PUBLIC_TRUSTLESS_NETWORK = originalEnv.trustlessNetwork
  }
  if (originalEnv.pollarNetwork === undefined) {
    delete process.env.NEXT_PUBLIC_POLLAR_NETWORK
  } else {
    process.env.NEXT_PUBLIC_POLLAR_NETWORK = originalEnv.pollarNetwork
  }
  if (originalEnv.usdcIssuer === undefined) {
    delete process.env.NEXT_PUBLIC_USDC_ISSUER
  } else {
    process.env.NEXT_PUBLIC_USDC_ISSUER = originalEnv.usdcIssuer
  }
})

describe('classic USDC issuer resolution', () => {
  test('uses the documented issuer pair and accepts a valid custom issuer', () => {
    expect(resolveClassicUsdcIssuer({ network: 'testnet', configuredIssuer: '' })).toBe(
      CLASSIC_USDC_ISSUERS.testnet,
    )
    expect(resolveClassicUsdcIssuer({ network: 'mainnet', configuredIssuer: '' })).toBe(
      CLASSIC_USDC_ISSUERS.mainnet,
    )

    const customIssuer = Keypair.random().publicKey()
    expect(resolveClassicUsdcIssuer({ network: 'testnet', configuredIssuer: customIssuer })).toBe(
      customIssuer,
    )
  })

  test('rejects a known issuer configured for the other network', () => {
    expect(() =>
      resolveClassicUsdcIssuer({
        network: 'mainnet',
        configuredIssuer: CLASSIC_USDC_ISSUERS.testnet,
      }),
    ).toThrow(/documented testnet issuer/i)
    expect(() =>
      resolveClassicUsdcIssuer({
        network: 'testnet',
        configuredIssuer: CLASSIC_USDC_ISSUERS.mainnet,
      }),
    ).toThrow(/documented mainnet issuer/i)
  })

  test('selects the exact USDC issuer when an account has multiple USDC assets', () => {
    const wrongIssuer = Keypair.random().publicKey()
    const balances = [
      { code: 'USDC', issuer: wrongIssuer, balance: '99.00' },
      { code: 'USDC', issuer: CLASSIC_USDC_ISSUERS.testnet, balance: '12.34' },
    ]

    expect(findClassicUsdcBalance(balances, CLASSIC_USDC_ISSUERS.testnet)?.balance).toBe('12.34')

    const pollarState = {
      step: 'loaded',
      data: { balances: balances.map((balance) => ({ ...balance, chain: 'STELLAR' })) },
    } as unknown as WalletBalanceState
    const summary = normalizePollarWalletBalance(pollarState)
    expect(summary?.usdc).toBe('12.34')
    expect(parseWalletUsdcBalance(summary)).toBe(12.34)
  })
})

describe('classic USDC balance and payment asset consistency', () => {
  test('displays and encodes the documented issuer for both network fixtures', async () => {
    const source = Keypair.random().publicKey()
    const account = new Account(source, '1')
    const accountWithBalances = Object.assign(account, { balances: [] as Array<Record<string, string>> })
    const serverPrototype = Horizon.Server.prototype
    const originalLoadAccount = Object.getOwnPropertyDescriptor(serverPrototype, 'loadAccount')
    Object.defineProperty(serverPrototype, 'loadAccount', {
      configurable: true,
      value: async () => accountWithBalances,
    })

    try {
      for (const network of ['testnet', 'mainnet'] as const) {
        process.env.NEXT_PUBLIC_TRUSTLESS_NETWORK = network
        process.env.NEXT_PUBLIC_POLLAR_NETWORK = network
        delete process.env.NEXT_PUBLIC_USDC_ISSUER

        const otherIssuer = CLASSIC_USDC_ISSUERS[network === 'mainnet' ? 'testnet' : 'mainnet']
        accountWithBalances.balances = [
          {
            asset_type: 'credit_alphanum4',
            asset_code: 'USDC',
            asset_issuer: otherIssuer,
            balance: '99.00',
          },
          {
            asset_type: 'credit_alphanum4',
            asset_code: 'USDC',
            asset_issuer: CLASSIC_USDC_ISSUERS[network],
            balance: '12.34',
          },
        ]

        const balanceSummary = await fetchHorizonBalances(source)
        expect(parseWalletUsdcBalance(balanceSummary)).toBe(12.34)

        const supplier = Keypair.random().publicKey()
        const platform = Keypair.random().publicKey()
        const xdr = await buildUsdcSplitPaymentXdr({
          sourceAddress: source,
          supplierAddress: supplier,
          platformAddress: platform,
          principal: 100,
        })
        const decoded = TransactionBuilder.fromXDR(
          xdr,
          getStellarNetworkConfig(network).networkPassphrase,
        )
        const assets = decoded.operations.map((operation) => {
          expect(operation.type).toBe('payment')
          if (operation.type !== 'payment') throw new Error('Expected a payment operation')
          return operation.asset
        })

        expect(assets).toHaveLength(2)
        for (const asset of assets) {
          expect(asset).toBeInstanceOf(Asset)
          expect(asset.getCode()).toBe('USDC')
          expect(asset.getIssuer()).toBe(CLASSIC_USDC_ISSUERS[network])
        }
      }
    } finally {
      if (originalLoadAccount) {
        Object.defineProperty(serverPrototype, 'loadAccount', originalLoadAccount)
      } else {
        delete (serverPrototype as Partial<typeof serverPrototype>).loadAccount
      }
    }
  })
})
