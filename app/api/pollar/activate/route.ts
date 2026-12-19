import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

const DEFAULT_POLLAR_SERVER_API = 'https://server.api.pollar.xyz/v3'
const STELLAR_PUBLIC_KEY = /^G[A-Z2-7]{55}$/
const DEFAULT_STELLAR_NETWORK = 'PUBLIC'

/**
 * Typed activation outcome exposed to feature callers so they can distinguish
 * a completed activation from one that is pending approval or retryable.
 */
export type ActivationOutcome =
  | 'active'
  | 'pending_approval'
  | 'temporary_failure'
  | 'already_funded'

export interface ActivationResult {
  outcome: ActivationOutcome
  status: ActivationOutcome
  message: string
  publicKey?: string
  network?: string
  requestId?: string
  retryable?: boolean
  reconciled?: boolean
}

type ProfileRow = {
  id: string
  wallet_status?: string | null
  wallet_provider?: string | null
  stellar_public_key?: string | null
  stellar_network?: string | null
  pollar_wallet_id?: string | null
  pollar_wallet_public_key?: string | null
  pollar_wallet_network?: string | null
  pollar_wallet_verified?: boolean | null
}

type PollarFundResponse = {
  status?: string
  error?: string
  message?: string
  code?: string
  content?: { publicKey?: string; requestId?: string; network?: string }
} | null

function serverApiBase(): string {
  const raw = (process.env.POLLAR_SERVER_API_URL ?? DEFAULT_POLLAR_SERVER_API).replace(/\/$/, '')
  if (raw.endsWith('/v3') || raw.endsWith('/v1')) return raw
  return `${raw}/v3`
}

function normalizeNetwork(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_STELLAR_NETWORK
  const trimmed = value.trim().toUpperCase()
  if (!trimmed) return DEFAULT_STELLAR_NETWORK
  if (trimmed === 'PUBLIC' || trimmed === 'MAINNET') return 'PUBLIC'
  if (trimmed === 'TESTNET') return 'TESTNET'
  return trimmed
}

function jsonResult(result: ActivationResult, status = 200) {
  return NextResponse.json(result, { status })
}

/**
 * In-process idempotency/concurrency guard keyed by user + address + network.
 * Concurrent requests for the same target share a single provider funding call;
 * completed successes are remembered so repeated requests do not re-fund.
 */
type InFlightEntry = {
  promise: Promise<ActivationResult>
  settledAt?: number
}

const globalForActivation = globalThis as unknown as {
  __pollarActivationInFlight?: Map<string, InFlightEntry>
}

const inFlight: Map<string, InFlightEntry> =
  globalForActivation.__pollarActivationInFlight ?? new Map<string, InFlightEntry>()
globalForActivation.__pollarActivationInFlight = inFlight

const COMPLETED_TTL_MS = 5 * 60 * 1000

function activationKey(userId: string, publicKey: string, network: string): string {
  return `${userId}:${publicKey}:${network}`
}

function pruneCompleted(now: number) {
  for (const [key, entry] of inFlight) {
    if (entry.settledAt && now - entry.settledAt > COMPLETED_TTL_MS) {
      inFlight.delete(key)
    }
  }
}

async function persistActiveProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  publicKey: string,
  network: string,
): Promise<boolean> {
  const { error } = await supabase
    .from('profiles')
    .update({
      wallet_status: 'active',
      wallet_provider: 'pollar',
      stellar_public_key: publicKey,
      stellar_network: network,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
  return !error
}

async function reconcileProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  publicKey: string,
  network: string,
): Promise<boolean> {
  // Retry the local write a few times; if it still fails, surface reconciled=false
  // so callers know the provider succeeded but the profile is out of sync.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const ok = await persistActiveProfile(supabase, userId, publicKey, network)
    if (ok) return true
  }
  return false
}

async function callPollarFund(
  publicKey: string,
  network: string,
  secretKey: string,
): Promise<{ response: Response; data: PollarFundResponse }> {
  const fundUrl = `${serverApiBase()}/wallets/fund`
  const response = await fetch(fundUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-pollar-api-key': secretKey,
    },
    body: JSON.stringify({ publicKey, network }),
  })
  const data = (await response.json().catch(() => null)) as PollarFundResponse
  return { response, data }
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return jsonResult(
      {
        outcome: 'temporary_failure',
        status: 'temporary_failure',
        message: 'Unauthorized',
        retryable: false,
      },
      401,
    )
  }

  const payload = (await request.json().catch(() => null)) as
    | { publicKey?: unknown; walletId?: unknown; network?: unknown }
    | null

  const callerPublicKey =
    typeof payload?.publicKey === 'string'
      ? payload.publicKey.trim()
      : typeof payload?.walletId === 'string'
        ? payload.walletId.trim()
        : ''

  // Load the authenticated user's profile to derive the bound wallet target.
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select(
      'id, wallet_status, wallet_provider, stellar_public_key, stellar_network, pollar_wallet_id, pollar_wallet_public_key, pollar_wallet_network, pollar_wallet_verified',
    )
    .eq('id', user.id)
    .maybeSingle<ProfileRow>()

  if (profileError) {
    return jsonResult(
      {
        outcome: 'temporary_failure',
        status: 'temporary_failure',
        message: 'Unable to load wallet profile',
        retryable: true,
      },
      500,
    )
  }

  if (!profile) {
    return jsonResult(
      {
        outcome: 'temporary_failure',
        status: 'temporary_failure',
        message: 'Wallet profile not found',
        retryable: false,
      },
      404,
    )
  }

  // Derive the intended address and network from verified Pollar metadata.
  // The external-wallet path is preserved: a profile that already carries a
  // verified stellar_public_key (non-Pollar provider) keeps using that address.
  const verifiedPollarKey =
    profile.pollar_wallet_verified && typeof profile.pollar_wallet_public_key === 'string'
      ? profile.pollar_wallet_public_key.trim()
      : ''

  const profileStellarKey =
    typeof profile.stellar_public_key === 'string' ? profile.stellar_public_key.trim() : ''

  const isExternalWallet =
    profile.wallet_provider !== 'pollar' && STELLAR_PUBLIC_KEY.test(profileStellarKey)

  const boundPublicKey = isExternalWallet
    ? profileStellarKey
    : STELLAR_PUBLIC_KEY.test(verifiedPollarKey)
      ? verifiedPollarKey
      : STELLAR_PUBLIC_KEY.test(profileStellarKey)
        ? profileStellarKey
        : ''

  if (!STELLAR_PUBLIC_KEY.test(boundPublicKey)) {
    return jsonResult(
      {
        outcome: 'temporary_failure',
        status: 'temporary_failure',
        message: 'No verified Pollar wallet is bound to this account',
        retryable: false,
      },
      400,
    )
  }

  // Reject unrelated or mismatched addresses BEFORE any provider call.
  if (callerPublicKey && callerPublicKey !== boundPublicKey) {
    return jsonResult(
      {
        outcome: 'temporary_failure',
        status: 'temporary_failure',
        message: 'Requested wallet does not match the wallet bound to this account',
        retryable: false,
      },
      403,
    )
  }

  const boundNetwork = normalizeNetwork(
    profile.pollar_wallet_network ?? profile.stellar_network ?? DEFAULT_STELLAR_NETWORK,
  )

  if (payload?.network !== undefined) {
    const requestedNetwork = normalizeNetwork(payload.network)
    if (requestedNetwork !== boundNetwork) {
      return jsonResult(
        {
          outcome: 'temporary_failure',
          status: 'temporary_failure',
          message: 'Requested network does not match the wallet network',
          retryable: false,
        },
        403,
      )
    }
  }

  // Already active locally: idempotent success, no provider call.
  if (profile.wallet_status === 'active' && profile.wallet_provider === 'pollar') {
    return jsonResult({
      outcome: 'already_funded',
      status: 'already_funded',
      message: 'Wallet activation already completed',
      publicKey: boundPublicKey,
      network: boundNetwork,
    })
  }

  const secretKey = process.env.POLLAR_SECRET_KEY
  if (!secretKey) {
    return jsonResult(
      {
        outcome: 'temporary_failure',
        status: 'temporary_failure',
        message: 'Pollar secret key is not configured',
        retryable: true,
      },
      500,
    )
  }

  const key = activationKey(user.id, boundPublicKey, boundNetwork)
  const now = Date.now()
  pruneCompleted(now)

  const existing = inFlight.get(key)
  if (existing) {
    // Share the in-flight or recently completed result to avoid duplicate funding.
    const shared = await existing.promise
    return jsonResult(shared, 200)
  }

  const run = (async (): Promise<ActivationResult> => {
    try {
      const { response, data } = await callPollarFund(boundPublicKey, boundNetwork, secretKey)

      const alreadyFunded = response.status === 409 || data?.code === 'WALLET_ALREADY_FUNDED'
      if (alreadyFunded) {
        const persisted = await reconcileProfile(supabase, user.id, boundPublicKey, boundNetwork)
        return {
          outcome: 'already_funded',
          status: 'already_funded',
          message: 'Wallet activation already completed',
          publicKey: boundPublicKey,
          network: boundNetwork,
          reconciled: persisted,
        }
      }

      if (response.status === 202) {
        return {
          outcome: 'pending_approval',
          status: 'pending_approval',
          message:
            'Pollar opened the account-creation request. Approve it in the Pollar wallet to finish activation.',
          publicKey: boundPublicKey,
          network: boundNetwork,
          requestId: data?.content?.requestId,
          retryable: true,
        }
      }

      if (!response.ok) {
        const errorMessage =
          data?.error ||
          data?.message ||
          data?.code ||
          (response.status === 400
            ? 'Invalid Stellar public key'
            : response.status === 402
              ? 'Wallet activation requires funding'
              : response.status === 404
                ? 'Pollar does not recognize this wallet'
                : 'Failed to activate wallet')
        const retryable = response.status >= 500 || response.status === 429
        return {
          outcome: 'temporary_failure',
          status: 'temporary_failure',
          message: errorMessage,
          publicKey: boundPublicKey,
          network: boundNetwork,
          retryable,
        }
      }

      // Provider success: persist locally, reconciling if the write fails.
      const persisted = await reconcileProfile(supabase, user.id, boundPublicKey, boundNetwork)
      return {
        outcome: 'active',
        status: 'active',
        message: data?.message ?? 'Wallet activated',
        publicKey: boundPublicKey,
        network: boundNetwork,
        reconciled: persisted,
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to activate wallet'
      return {
        outcome: 'temporary_failure',
        status: 'temporary_failure',
        message,
        publicKey: boundPublicKey,
        network: boundNetwork,
        retryable: true,
      }
    }
  })()

  inFlight.set(key, { promise: run })

  const result = await run
  const entry = inFlight.get(key)
  if (entry) {
    entry.settledAt = Date.now()
  }

  // Only cache successful/terminal outcomes; allow retries after temporary failures.
  if (result.outcome === 'temporary_failure') {
    inFlight.delete(key)
  }

  return jsonResult(result, 200)
}
