import { NextResponse } from 'next/server'
import { Horizon } from '@stellar/stellar-sdk'
import { requireAuth } from '@/lib/api/route-auth'
import {
  isLikelyStellarAccountId,
  isLikelyStellarContractId,
} from '@/lib/defindex/stellar-address'
import { getStellarNetworkConfig, type StellarNetwork } from '@/lib/stellar/network-config'
import {
  BLEND_TESTNET_USDC_CONTRACT,
  extractClassicBlendBalances,
  getVaultSacClassicAsset,
  horizonIndicatesVaultSacTrust,
} from '@/lib/stellar/vault-asset-trustline'

export const dynamic = 'force-dynamic'

/** GET /api/stellar/trustline-status?account=G…&assetContract=C…&symbol=USDC */
export async function GET(request: Request) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const account = searchParams.get('account')?.trim() ?? ''
  const assetContract = searchParams.get('assetContract')?.trim() ?? ''
  const symbol = searchParams.get('symbol')?.trim() ?? undefined

  if (!account || (!isLikelyStellarAccountId(account) && !isLikelyStellarContractId(account))) {
    return NextResponse.json(
      { error: 'Valid Stellar account (G…) or contract (C…) is required.' },
      { status: 400 },
    )
  }
  if (!assetContract || !isLikelyStellarContractId(assetContract)) {
    return NextResponse.json({ error: 'Valid assetContract (C…) is required.' }, { status: 400 })
  }

  const network: StellarNetwork =
    process.env.NEXT_PUBLIC_TRUSTLESS_NETWORK === 'mainnet' ? 'mainnet' : 'testnet'

  if (isLikelyStellarContractId(account)) {
    return NextResponse.json({
      hasTrustline: null,
      hasVaultSacTrust: null,
      status: 'unknown',
      reason: 'contract_account_trustline_not_applicable',
      network,
      assetIdentity: getVaultSacClassicAsset(assetContract, network),
      accountType: 'C',
      hasClassicBlendUsdc: false,
      classicBlendBalances: [],
      account,
      assetContract,
      symbol: symbol ?? null,
      vaultAssetIsSac: true,
      blendSacContract: BLEND_TESTNET_USDC_CONTRACT,
    })
  }
  const { horizonUrl } = getStellarNetworkConfig(network)

  try {
    const server = new Horizon.Server(horizonUrl)
    const loaded = await server.loadAccount(account)

    const allBalances = loaded.balances
    const classicBlendBalances = extractClassicBlendBalances(allBalances)
    const hasClassicBlendUsdc = classicBlendBalances.some((b) => b.code === 'USDC')

    const trustStatus = horizonIndicatesVaultSacTrust(allBalances, assetContract, network)
    const classicAsset = getVaultSacClassicAsset(assetContract, network)
    const hasVaultSacTrust =
      trustStatus === 'unknown' ? null : trustStatus === 'ready'

    return NextResponse.json({
      /** @deprecated use status/hasVaultSacTrust; null means it could not be verified */
      hasTrustline: hasVaultSacTrust,
      hasVaultSacTrust,
      status: trustStatus,
      reason: trustStatus === 'unknown' ? 'unsupported_asset_identity' : undefined,
      network,
      assetIdentity: classicAsset,
      accountType: 'G',
      hasClassicBlendUsdc,
      classicBlendBalances,
      account,
      assetContract,
      symbol: symbol ?? null,
      vaultAssetIsSac: assetContract.startsWith('C'),
      blendSacContract: BLEND_TESTNET_USDC_CONTRACT,
    })
  } catch (error) {
    const candidate =
      error && typeof error === 'object'
        ? (error as { status?: unknown; response?: { status?: unknown } })
        : null
    const providerStatus =
      typeof candidate?.status === 'number'
        ? candidate.status
        : typeof candidate?.response?.status === 'number'
          ? candidate.response.status
          : undefined
    const reason =
      providerStatus === 404
        ? 'account_unavailable'
        : providerStatus === 429
          ? 'provider_rate_limited'
          : 'provider_unavailable'
    const message =
      providerStatus === 404
        ? 'The Stellar account is not available on this network.'
        : 'The Stellar provider could not verify the account state.'
    return NextResponse.json({
      hasTrustline: null,
      hasVaultSacTrust: null,
      status: 'unknown',
      reason,
      error: message,
      network,
      assetIdentity: getVaultSacClassicAsset(assetContract, network),
      accountType: 'G',
      hasClassicBlendUsdc: false,
      classicBlendBalances: [],
      account,
      assetContract,
      symbol: symbol ?? null,
      vaultAssetIsSac: true,
      blendSacContract: BLEND_TESTNET_USDC_CONTRACT,
    })
  }
}
