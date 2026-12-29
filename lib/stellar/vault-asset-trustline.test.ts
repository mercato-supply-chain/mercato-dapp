import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  BLEND_TESTNET_USDC_CONTRACT,
  BLEND_TESTNET_USDC_CLASSIC,
  BLEND_TESTNET_POOL_ISSUER,
  getVaultAssetTrustlineCopyTargets,
  horizonIndicatesVaultSacTrust,
  isExactBlendTestnetUsdcAsset,
} from './vault-asset-trustline'

describe('vault SAC trustline readiness', () => {
  it('does not accept a same-code USDC line from a different issuer', () => {
    const status = horizonIndicatesVaultSacTrust(
      [
        {
          asset_type: 'credit_alphanum4',
          asset_code: 'USDC',
          asset_issuer: 'GDIFFERENTISSUER',
          balance: '1',
        },
      ],
      BLEND_TESTNET_USDC_CONTRACT,
      'testnet',
    )
    assert.equal(status, 'missing')
  })

  it('accepts the exact Blend Testnet USDC classic line', () => {
    const status = horizonIndicatesVaultSacTrust(
      [
        {
          asset_type: 'credit_alphanum4',
          asset_code: 'USDC',
          asset_issuer: BLEND_TESTNET_POOL_ISSUER,
          balance: '1',
        },
      ],
      BLEND_TESTNET_USDC_CONTRACT,
      'testnet',
    )
    assert.equal(status, 'ready')
  })

  it('reports missing for an absent exact line', () => {
    assert.equal(
      horizonIndicatesVaultSacTrust([], BLEND_TESTNET_USDC_CONTRACT, 'testnet'),
      'missing',
    )
  })

  it('reports unknown for an unrecognized SAC identity', () => {
    assert.equal(
      horizonIndicatesVaultSacTrust(
        [],
        'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
        'testnet',
      ),
      'unknown',
    )
  })

  it('does not show Blend Testnet guidance on Mainnet', () => {
    assert.equal(isExactBlendTestnetUsdcAsset(BLEND_TESTNET_USDC_CONTRACT, 'mainnet'), false)
    const targets = getVaultAssetTrustlineCopyTargets(
      BLEND_TESTNET_USDC_CONTRACT,
      'USDC',
      'USDC',
      'mainnet',
    )
    assert.equal(targets.some((target) => target.id === 'faucet'), false)
    assert.equal(targets.some((target) => target.value === BLEND_TESTNET_USDC_CLASSIC), false)
  })

  it('shows Blend Testnet guidance only for the exact matching Testnet asset', () => {
    const exact = getVaultAssetTrustlineCopyTargets(
      BLEND_TESTNET_USDC_CONTRACT,
      'USDC',
      'USDC',
      'testnet',
    )
    assert.equal(exact.some((target) => target.id === 'faucet'), true)

    const sameCodeDifferentIssuerContract =
      'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
    const other = getVaultAssetTrustlineCopyTargets(
      sameCodeDifferentIssuerContract,
      'USDC',
      'USDC',
      'testnet',
    )
    assert.equal(other.some((target) => target.id === 'faucet'), false)
  })
})
