import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { StrKey } from '@stellar/stellar-sdk'
import {
  isValidStellarAccountStrKey,
  isValidStellarContractStrKey,
  resolveUsdcTrustline,
  STELLAR_USDC_SACS,
  TRUSTLESS_WORK_USDC_ISSUERS,
  USDC_DECIMALS,
  validateUsdcTrustline,
} from './trustlines'
import {
  buildRepaymentEscrowDraft,
  toTrustlessWorkDeploymentPayload,
  type RepaymentEscrowDeploymentDraft,
  type RepaymentEscrowDeploymentInput,
  type TrustlessConfigSnapshot,
} from './repayment-deployment-draft'
import { validateRepaymentEscrowDraft } from './repayment-deployment-validation'

const TEST_SIGNER = 'GAGZSSVI7IJ7G4B57SCOPHFYV3YSS76ONOC22XOOEF47SP4OZJPG4BXS'
const TEST_INVESTOR = 'GCNN2B23WJT5ZZ25FGK7M6N44SI3S7KUSM6J4GKEHMVN7VDYGC336XPN'
const BAD_CHECKSUM_ACCOUNT =
  'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA6'

const BASE_INPUT: RepaymentEscrowDeploymentInput = {
  dealId: 'deal-331',
  productName: 'Organic Coffee Lot',
  principal: 10000,
  aprPercent: 12,
  termDays: 60,
  investorAddress: TEST_INVESTOR,
  signerChannel: TEST_SIGNER,
}

function makeConfig(
  network: 'testnet' | 'mainnet',
  overrides?: Partial<TrustlessConfigSnapshot['trustline']>,
): TrustlessConfigSnapshot {
  const resolved = resolveUsdcTrustline({ network, env: {} })
  return {
    network,
    platformAddress: TEST_SIGNER,
    platformFeePercent: 1,
    trustline: {
      address: overrides?.address ?? resolved.address,
      symbol: overrides?.symbol ?? resolved.symbol,
    },
  }
}

describe('Stellar StrKey checksum parity', () => {
  it('matches @stellar/stellar-sdk StrKey validation for G... accounts and C... contracts', () => {
    const samples = [
      TRUSTLESS_WORK_USDC_ISSUERS.testnet,
      TRUSTLESS_WORK_USDC_ISSUERS.mainnet,
      STELLAR_USDC_SACS.testnet,
      STELLAR_USDC_SACS.mainnet,
      TEST_SIGNER,
      TEST_INVESTOR,
      BAD_CHECKSUM_ACCOUNT,
      'not-an-address',
      '',
    ]

    for (const sample of samples) {
      assert.equal(
        isValidStellarAccountStrKey(sample),
        StrKey.isValidEd25519PublicKey(sample),
        `account strkey mismatch for ${sample}`,
      )
      assert.equal(
        isValidStellarContractStrKey(sample),
        StrKey.isValidContract(sample),
        `contract strkey mismatch for ${sample}`,
      )
    }
  })
})

describe('resolveUsdcTrustline (#331)', () => {
  it('resolves documented Trustless Work USDC issuers per active network by default', () => {
    const testnet = resolveUsdcTrustline({ env: { networkEnv: 'testnet' } })
    assert.deepEqual(testnet, {
      name: 'USDC',
      symbol: 'USDC',
      address: TRUSTLESS_WORK_USDC_ISSUERS.testnet,
      decimals: USDC_DECIMALS,
      network: 'testnet',
      source: 'default',
      envVar: 'NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS_TESTNET',
    })

    const mainnet = resolveUsdcTrustline({ env: { networkEnv: 'mainnet' } })
    assert.deepEqual(mainnet, {
      name: 'USDC',
      symbol: 'USDC',
      address: TRUSTLESS_WORK_USDC_ISSUERS.mainnet,
      decimals: USDC_DECIMALS,
      network: 'mainnet',
      source: 'default',
      envVar: 'NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS_MAINNET',
    })
  })

  it('prefers network-specific env overrides over the shared legacy env var', () => {
    const mainnet = resolveUsdcTrustline({
      env: {
        networkEnv: 'mainnet',
        sharedAddress: TRUSTLESS_WORK_USDC_ISSUERS.testnet,
        mainnetAddress: TRUSTLESS_WORK_USDC_ISSUERS.mainnet,
      },
    })
    assert.equal(mainnet.address, TRUSTLESS_WORK_USDC_ISSUERS.mainnet)
    assert.equal(mainnet.source, 'network_env')
    assert.equal(mainnet.envVar, 'NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS_MAINNET')

    const sharedFallback = resolveUsdcTrustline({
      env: {
        networkEnv: 'mainnet',
        sharedAddress: TRUSTLESS_WORK_USDC_ISSUERS.testnet,
      },
    })
    assert.equal(sharedFallback.address, TRUSTLESS_WORK_USDC_ISSUERS.testnet)
    assert.equal(sharedFallback.source, 'shared_env')
    assert.equal(sharedFallback.envVar, 'NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS')
  })
})

describe('validateUsdcTrustline and draft validation (#331)', () => {
  it('accepts valid Testnet and Mainnet pairs and produces the expected Trustless Work payload', () => {
    for (const network of ['testnet', 'mainnet'] as const) {
      const draft = buildRepaymentEscrowDraft(BASE_INPUT, makeConfig(network))
      const validation = validateRepaymentEscrowDraft(draft, draft, { nodeEnv: 'production' })

      assert.equal(validation.ok, true)
      assert.deepEqual(validation.errors, [])

      const payload = toTrustlessWorkDeploymentPayload(draft)
      assert.deepEqual(payload.trustline, {
        address: TRUSTLESS_WORK_USDC_ISSUERS[network],
        symbol: 'USDC',
      })
    }
  })

  it('blocks Mainnet + Testnet issuer mismatch with environment-appropriate operator guidance', () => {
    const validMainnetDraft = buildRepaymentEscrowDraft(BASE_INPUT, makeConfig('mainnet'))
    const mismatchedDraft: RepaymentEscrowDeploymentDraft = {
      ...validMainnetDraft,
      trustline: { address: TRUSTLESS_WORK_USDC_ISSUERS.testnet, symbol: 'USDC' },
    }

    const prodValidation = validateRepaymentEscrowDraft(mismatchedDraft, undefined, {
      nodeEnv: 'production',
      envVar: 'NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS',
    })
    assert.equal(prodValidation.ok, false)
    const prodError = prodValidation.errors.find((e) => e.code === 'network_mismatch')
    assert.ok(prodError)
    assert.match(prodError.message, /testnet issuer/i)
    assert.match(prodError.message, /deployed environment/i)
    assert.match(prodError.message, /NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS/)
    assert.match(prodError.message, /NEXT_PUBLIC_TRUSTLESS_NETWORK=mainnet/)
    assert.match(prodError.message, /rebuild and redeploy/i)
    assert.doesNotMatch(prodError.message, /dev server/i)

    const devValidation = validateRepaymentEscrowDraft(mismatchedDraft, undefined, {
      nodeEnv: 'development',
      envVar: 'NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS',
    })
    const devError = devValidation.errors.find((e) => e.code === 'network_mismatch')
    assert.ok(devError)
    assert.match(devError.message, /development environment/i)
    assert.match(devError.message, /Restart the dev server/i)

    assert.throws(
      () =>
        buildRepaymentEscrowDraft(
          BASE_INPUT,
          makeConfig('mainnet', { address: TRUSTLESS_WORK_USDC_ISSUERS.testnet }),
          { nodeEnv: 'production' },
        ),
      /rebuild and redeploy/i,
    )
  })

  it('blocks Testnet + Mainnet issuer mismatch in both draft builder and validator', () => {
    const validTestnetDraft = buildRepaymentEscrowDraft(BASE_INPUT, makeConfig('testnet'))
    const mismatchedDraft: RepaymentEscrowDeploymentDraft = {
      ...validTestnetDraft,
      trustline: { address: TRUSTLESS_WORK_USDC_ISSUERS.mainnet, symbol: 'USDC' },
    }

    const validation = validateRepaymentEscrowDraft(mismatchedDraft, undefined, {
      nodeEnv: 'production',
    })
    assert.equal(validation.ok, false)
    const err = validation.errors.find((e) => e.code === 'network_mismatch')
    assert.ok(err)
    assert.match(err.message, /mainnet issuer/i)
    assert.match(err.message, /NEXT_PUBLIC_TRUSTLESS_NETWORK=testnet/)

    assert.throws(
      () =>
        buildRepaymentEscrowDraft(
          BASE_INPUT,
          makeConfig('testnet', { address: TRUSTLESS_WORK_USDC_ISSUERS.mainnet }),
          { nodeEnv: 'development' },
        ),
      /Restart the dev server/i,
    )
  })

  it('rejects missing, malformed, bad-checksum, SAC contract (C...), non-USDC symbol, and unexpected issuer values', () => {
    const missing = validateUsdcTrustline({
      network: 'mainnet',
      address: '   ',
      symbol: 'USDC',
      nodeEnv: 'production',
    })
    assert.equal(missing[0]?.code, 'configuration_error')
    assert.equal(missing[0]?.reason, 'missing_address')
    assert.match(missing[0]?.message ?? '', /rebuild and redeploy/i)

    const malformed = validateUsdcTrustline({
      network: 'testnet',
      address: 'GBAD-ADDRESS',
      symbol: 'USDC',
      nodeEnv: 'development',
    })
    assert.equal(malformed[0]?.code, 'configuration_error')
    assert.equal(malformed[0]?.reason, 'malformed_address')
    assert.match(malformed[0]?.message ?? '', /Restart the dev server/i)

    const badChecksum = validateUsdcTrustline({
      network: 'testnet',
      address: BAD_CHECKSUM_ACCOUNT,
      symbol: 'USDC',
      nodeEnv: 'production',
    })
    assert.equal(badChecksum[0]?.code, 'configuration_error')
    assert.equal(badChecksum[0]?.reason, 'malformed_address')

    const sameNetSac = validateUsdcTrustline({
      network: 'mainnet',
      address: STELLAR_USDC_SACS.mainnet,
      symbol: 'USDC',
      nodeEnv: 'production',
    })
    assert.equal(sameNetSac[0]?.code, 'configuration_error')
    assert.equal(sameNetSac[0]?.reason, 'wrong_identifier_type')
    assert.match(sameNetSac[0]?.message ?? '', /Soroban contract ID \(C\.\.\.\)/)

    const crossNetSac = validateUsdcTrustline({
      network: 'mainnet',
      address: STELLAR_USDC_SACS.testnet,
      symbol: 'USDC',
      nodeEnv: 'production',
    })
    assert.equal(crossNetSac[0]?.code, 'network_mismatch')
    assert.equal(crossNetSac[0]?.reason, 'network_mismatch')

    const unexpectedIssuer = validateUsdcTrustline({
      network: 'testnet',
      address: TEST_SIGNER,
      symbol: 'USDC',
      nodeEnv: 'production',
    })
    assert.equal(unexpectedIssuer[0]?.code, 'configuration_error')
    assert.equal(unexpectedIssuer[0]?.reason, 'unexpected_issuer')

    const missingSymbol = validateUsdcTrustline({
      network: 'testnet',
      address: TRUSTLESS_WORK_USDC_ISSUERS.testnet,
      symbol: ' ',
      nodeEnv: 'production',
    })
    assert.equal(missingSymbol[0]?.code, 'configuration_error')
    assert.equal(missingSymbol[0]?.reason, 'missing_symbol')

    const wrongSymbol = validateUsdcTrustline({
      network: 'mainnet',
      address: TRUSTLESS_WORK_USDC_ISSUERS.mainnet,
      symbol: 'EURC',
      nodeEnv: 'production',
    })
    assert.equal(wrongSymbol[0]?.code, 'configuration_error')
    assert.equal(wrongSymbol[0]?.reason, 'unsupported_symbol')
  })
})
