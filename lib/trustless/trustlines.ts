import { getAppStellarNetwork, type StellarNetwork } from '@/lib/stellar/network-config'

/**
 * Trustline configuration and validation for Stellar assets used in Trustless Work
 * repayment escrows.
 *
 * Trustless Work expects the classic Stellar asset issuer account (`G...`) paired
 * with the asset symbol (`USDC`), not a Soroban Stellar Asset Contract (`C...`).
 *
 * @see https://docs.trustlesswork.com/trustless-work/introduction/stellar-and-soroban-the-backbone-of-trustless-work/trustlines
 */

/** Documented Circle USDC issuer accounts accepted by Trustless Work per Stellar network. */
export const TRUSTLESS_WORK_USDC_ISSUERS = {
  testnet: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
  mainnet: 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
} as const satisfies Record<StellarNetwork, string>

/**
 * Known Circle USDC Stellar Asset Contract (SAC) IDs (`C...`).
 * Tracked so configuration validation can distinguish a SAC contract ID from the
 * classic USDC issuer account (`G...`) expected by Trustless Work.
 */
export const STELLAR_USDC_SACS = {
  testnet: 'CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA',
  mainnet: 'CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75',
} as const satisfies Record<StellarNetwork, string>

export const USDC_TRUSTLINE_SYMBOL = 'USDC' as const

/** 10^7 — Stellar classic assets use 7 decimal places (stroops). */
export const USDC_DECIMALS = 10_000_000

export type TrustlineConfigSource = 'network_env' | 'shared_env' | 'default'

export interface TrustlineEnvSnapshot {
  readonly networkEnv?: string
  readonly sharedAddress?: string
  readonly testnetAddress?: string
  readonly mainnetAddress?: string
  readonly nodeEnv?: string
}

export interface ResolvedUsdcTrustline {
  readonly name: 'USDC'
  readonly symbol: typeof USDC_TRUSTLINE_SYMBOL
  readonly address: string
  readonly decimals: typeof USDC_DECIMALS
  readonly network: StellarNetwork
  readonly source: TrustlineConfigSource
  readonly envVar: string
}

export type TrustlineValidationIssueCode = 'configuration_error' | 'network_mismatch'

export type TrustlineValidationReason =
  | 'missing_address'
  | 'missing_symbol'
  | 'unsupported_symbol'
  | 'malformed_address'
  | 'wrong_identifier_type'
  | 'network_mismatch'
  | 'unexpected_issuer'

export interface TrustlineValidationIssue {
  readonly code: TrustlineValidationIssueCode
  readonly reason: TrustlineValidationReason
  readonly message: string
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const STRKEY_LENGTH = 56
const STRKEY_VERSION_ACCOUNT_ID = 6 << 3 // 'G'
const STRKEY_VERSION_CONTRACT_ID = 2 << 3 // 'C'

function crc16Xmodem(bytes: Uint8Array, length: number): number {
  let crc = 0x0000
  for (let i = 0; i < length; i++) {
    let code = (crc >>> 8) & 0xff
    code ^= bytes[i] & 0xff
    code ^= code >>> 4
    crc = ((crc << 8) & 0xffff) ^ code ^ ((code << 5) & 0xffff) ^ ((code << 12) & 0xffff)
  }
  return crc & 0xffff
}

function decodeStellarStrKey(value: string): Uint8Array | null {
  if (value.length !== STRKEY_LENGTH) return null
  const out = new Uint8Array(35)
  let bits = 0
  let buffer = 0
  let offset = 0

  for (let i = 0; i < value.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(value[i])
    if (idx === -1) return null
    buffer = (buffer << 5) | idx
    bits += 5
    if (bits >= 8) {
      bits -= 8
      out[offset++] = (buffer >>> bits) & 0xff
    }
  }

  if (bits !== 0 || offset !== 35) return null
  const expectedChecksum = crc16Xmodem(out, 33)
  const actualChecksum = out[33] | (out[34] << 8)
  if (expectedChecksum !== actualChecksum) return null
  return out
}

/** Validates a Stellar Ed25519 account public key (`G...`) including CRC16 checksum. */
export function isValidStellarAccountStrKey(value: string): boolean {
  const decoded = decodeStellarStrKey(value)
  return decoded !== null && decoded[0] === STRKEY_VERSION_ACCOUNT_ID
}

/** Validates a Soroban contract ID (`C...`) including CRC16 checksum. */
export function isValidStellarContractStrKey(value: string): boolean {
  const decoded = decodeStellarStrKey(value)
  return decoded !== null && decoded[0] === STRKEY_VERSION_CONTRACT_ID
}

export function trustlineEnvVarForNetwork(network: StellarNetwork): string {
  return network === 'mainnet'
    ? 'NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS_MAINNET'
    : 'NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS_TESTNET'
}

export function resolveTrustlessNetwork(networkEnv?: string): StellarNetwork {
  if (networkEnv !== undefined) {
    return networkEnv.trim() === 'mainnet' ? 'mainnet' : 'testnet'
  }
  return getAppStellarNetwork()
}

/**
 * Reads public Trustless Work env vars using static property access so Next.js
 * can inline `NEXT_PUBLIC_*` values in client bundles.
 */
function readDefaultTrustlineEnv(): TrustlineEnvSnapshot {
  return {
    networkEnv: process.env.NEXT_PUBLIC_TRUSTLESS_NETWORK,
    sharedAddress: process.env.NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS,
    testnetAddress: process.env.NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS_TESTNET,
    mainnetAddress: process.env.NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS_MAINNET,
    nodeEnv: process.env.NODE_ENV,
  }
}

/**
 * Resolves the Trustless Work USDC trustline for the active Stellar network.
 *
 * Precedence:
 * 1. Network-specific override (`NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS_MAINNET` or
 *    `NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS_TESTNET`) when non-empty.
 * 2. Legacy shared override (`NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS`) when non-empty.
 * 3. Documented Trustless Work Circle USDC issuer for the active network.
 */
export function resolveUsdcTrustline(options?: {
  readonly network?: StellarNetwork
  readonly env?: TrustlineEnvSnapshot
}): ResolvedUsdcTrustline {
  const env = options?.env ?? readDefaultTrustlineEnv()
  const network = options?.network ?? resolveTrustlessNetwork(env.networkEnv)
  const networkEnvVar = trustlineEnvVarForNetwork(network)
  const networkOverride =
    (network === 'mainnet' ? env.mainnetAddress : env.testnetAddress)?.trim() ?? ''

  if (networkOverride) {
    return {
      name: 'USDC',
      symbol: USDC_TRUSTLINE_SYMBOL,
      address: networkOverride,
      decimals: USDC_DECIMALS,
      network,
      source: 'network_env',
      envVar: networkEnvVar,
    }
  }

  const sharedOverride = env.sharedAddress?.trim() ?? ''
  if (sharedOverride) {
    return {
      name: 'USDC',
      symbol: USDC_TRUSTLINE_SYMBOL,
      address: sharedOverride,
      decimals: USDC_DECIMALS,
      network,
      source: 'shared_env',
      envVar: 'NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS',
    }
  }

  return {
    name: 'USDC',
    symbol: USDC_TRUSTLINE_SYMBOL,
    address: TRUSTLESS_WORK_USDC_ISSUERS[network],
    decimals: USDC_DECIMALS,
    network,
    source: 'default',
    envVar: networkEnvVar,
  }
}

function runtimeEnvironmentLabel(nodeEnv?: string): 'development' | 'deployed' {
  return (nodeEnv ?? process.env.NODE_ENV) === 'development' ? 'development' : 'deployed'
}

function operatorReloadGuidance(configVar: string, nodeEnv?: string): string {
  const envLabel = runtimeEnvironmentLabel(nodeEnv)
  if (envLabel === 'development') {
    return `Restart the dev server so Next.js reloads NEXT_PUBLIC_TRUSTLESS_NETWORK and ${configVar}.`
  }
  return `Update NEXT_PUBLIC_TRUSTLESS_NETWORK and ${configVar} in your deployment environment, then rebuild and redeploy so the new public configuration is bundled.`
}

function findNetworkByMap(
  address: string,
  map: Readonly<Record<StellarNetwork, string>>,
): StellarNetwork | undefined {
  return (Object.keys(map) as StellarNetwork[]).find((network) => map[network] === address)
}

/**
 * Validates that a repayment escrow trustline specifies USDC with the documented
 * Trustless Work classic issuer account (`G...`) for the active Stellar network.
 */
export function validateUsdcTrustline(params: {
  readonly network: StellarNetwork
  readonly address: string
  readonly symbol: string
  readonly envVar?: string
  readonly nodeEnv?: string
}): readonly TrustlineValidationIssue[] {
  const { network } = params
  const address = params.address.trim()
  const symbol = params.symbol.trim()
  const expectedIssuer = TRUSTLESS_WORK_USDC_ISSUERS[network]
  const networkEnvVar = trustlineEnvVarForNetwork(network)
  const configVar = params.envVar ?? `NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS (or ${networkEnvVar})`
  const envLabel = runtimeEnvironmentLabel(params.nodeEnv)
  const guidance = operatorReloadGuidance(configVar, params.nodeEnv)
  const issues: TrustlineValidationIssue[] = []

  if (!symbol) {
    issues.push({
      code: 'configuration_error',
      reason: 'missing_symbol',
      message: `Repayment trustline asset symbol is missing for ${network} (${envLabel} environment). Expected "${USDC_TRUSTLINE_SYMBOL}".`,
    })
  } else if (symbol !== USDC_TRUSTLINE_SYMBOL) {
    issues.push({
      code: 'configuration_error',
      reason: 'unsupported_symbol',
      message: `Repayment trustline asset symbol "${symbol}" is not supported on ${network} (${envLabel} environment). Trustless Work repayments require "${USDC_TRUSTLINE_SYMBOL}".`,
    })
  }

  if (!address) {
    issues.push({
      code: 'configuration_error',
      reason: 'missing_address',
      message: `USDC trustline address is missing for ${network} (${envLabel} environment). Configure ${configVar} with the documented Trustless Work ${network} USDC issuer (${expectedIssuer}) or unset it to use the network default. ${guidance}`,
    })
    return issues
  }

  const knownSacNetwork = findNetworkByMap(address, STELLAR_USDC_SACS)
  if (knownSacNetwork && knownSacNetwork !== network) {
    issues.push({
      code: 'network_mismatch',
      reason: 'network_mismatch',
      message: `Configured trustline (${configVar}) is the ${knownSacNetwork} USDC Soroban contract ID (C...) while this ${envLabel} environment is running on ${network} (NEXT_PUBLIC_TRUSTLESS_NETWORK=${network}). Trustless Work requires the classic ${network} USDC issuer account (${expectedIssuer}, a G... account). ${guidance}`,
    })
    return issues
  }

  if (knownSacNetwork || isValidStellarContractStrKey(address) || /^C[A-Z2-7]{55}$/.test(address)) {
    issues.push({
      code: 'configuration_error',
      reason: 'wrong_identifier_type',
      message: `Configured trustline (${configVar}) is a Soroban contract ID (C...) in this ${envLabel} environment on ${network}. Trustless Work expects the classic ${network} USDC issuer account (${expectedIssuer}, a G... account), not a C... SAC contract ID. ${guidance}`,
    })
    return issues
  }

  if (!isValidStellarAccountStrKey(address)) {
    issues.push({
      code: 'configuration_error',
      reason: 'malformed_address',
      message: `Configured trustline (${configVar}) is malformed for ${network} (${envLabel} environment). Expected a valid Stellar issuer account (G...); documented Trustless Work ${network} USDC issuer is ${expectedIssuer}. ${guidance}`,
    })
    return issues
  }

  const issuerNetwork = findNetworkByMap(address, TRUSTLESS_WORK_USDC_ISSUERS)
  if (issuerNetwork && issuerNetwork !== network) {
    issues.push({
      code: 'network_mismatch',
      reason: 'network_mismatch',
      message: `Configured USDC trustline (${configVar}) is the ${issuerNetwork} issuer, but this ${envLabel} environment is running on ${network} (NEXT_PUBLIC_TRUSTLESS_NETWORK=${network}). Set ${configVar} to the ${network} USDC issuer (${expectedIssuer}) or switch NEXT_PUBLIC_TRUSTLESS_NETWORK to ${issuerNetwork}. ${guidance}`,
    })
    return issues
  }

  if (address !== expectedIssuer) {
    issues.push({
      code: 'configuration_error',
      reason: 'unexpected_issuer',
      message: `Configured trustline (${configVar}) does not match the documented Trustless Work ${network} USDC issuer (${expectedIssuer}) in this ${envLabel} environment. Update ${configVar} or unset it to use the ${network} default. ${guidance}`,
    })
  }

  return issues
}

export const USDC_TRUSTLINE = resolveUsdcTrustline()

export const TRUSTLINES = [USDC_TRUSTLINE] as const
