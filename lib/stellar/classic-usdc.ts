import { getAppStellarNetwork, type StellarNetwork } from '@/lib/stellar/network-config'
import { isValidStellarAccountStrKey } from '@/lib/trustless/trustlines'

/** Circle's classic USDC issuer accounts on Stellar. */
export const CLASSIC_USDC_ISSUERS = {
  testnet: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
  mainnet: 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
} as const satisfies Record<StellarNetwork, string>

export function resolveClassicUsdcIssuer(options?: {
  network?: StellarNetwork
  configuredIssuer?: string
}): string {
  const network = options?.network ?? getAppStellarNetwork()
  const issuer =
    (options?.configuredIssuer ?? process.env.NEXT_PUBLIC_USDC_ISSUER)?.trim() ?? ''

  if (!issuer) return CLASSIC_USDC_ISSUERS[network]

  const otherNetwork = network === 'mainnet' ? 'testnet' : 'mainnet'
  if (issuer === CLASSIC_USDC_ISSUERS[otherNetwork]) {
    throw new Error(
      `NEXT_PUBLIC_USDC_ISSUER is the documented ${otherNetwork} issuer, but the app is configured for ${network}.`,
    )
  }
  if (!isValidStellarAccountStrKey(issuer)) {
    throw new Error('NEXT_PUBLIC_USDC_ISSUER must be a valid Stellar issuer account (G...).')
  }

  return issuer
}

export function findClassicUsdcBalance<T>(
  records: readonly T[],
  issuer = resolveClassicUsdcIssuer(),
): T | undefined {
  return records.find((record) => {
    if (!record || typeof record !== 'object') return false

    const balance = record as Record<string, unknown>
    const asset = balance.asset
    const assetObject =
      asset && typeof asset === 'object' ? (asset as Record<string, unknown>) : undefined
    const code =
      balance.asset_code ??
      balance.code ??
      assetObject?.asset_code ??
      assetObject?.code ??
      (typeof asset === 'string' ? asset.split(':', 1)[0] : undefined)
    const assetIssuerFromString =
      typeof asset === 'string' && asset.includes(':') ? asset.slice(asset.indexOf(':') + 1) : undefined
    const assetIssuer =
      balance.asset_issuer ??
      balance.assetIssuer ??
      balance.issuer ??
      balance.issuerAddress ??
      assetObject?.asset_issuer ??
      assetObject?.issuer ??
      assetIssuerFromString

    return (
      typeof code === 'string' &&
      code.toUpperCase() === 'USDC' &&
      typeof assetIssuer === 'string' &&
      assetIssuer === issuer
    )
  })
}
