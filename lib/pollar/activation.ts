/**
 * Core activation logic for Pollar embedded-wallet funding.
 *
 * This module has no Next.js or Supabase server imports so it can be unit-tested
 * in isolation. The route handler in `app/api/pollar/activate/route.ts` wires it
 * to the real Supabase client and the global `fetch`.
 */

export const DEFAULT_POLLAR_SERVER_API = 'https://server.api.pollar.xyz/v3'
const STELLAR_PUBLIC_KEY = /^G[A-Z2-7]{55}$/

/**
 * Typed result of an activation attempt. Feature callers should branch on
 * `outcome` rather than relying on HTTP status alone.
 *
 * - `active`            – wallet is funded and the profile has been updated.
 * - `already_funded`    – provider reports it was funded before; profile reconciled.
 * - `pending_approval`  – provider accepted the request but needs user approval (HTTP 202).
 * - `temporary_failure` – transient provider error; caller may retry.
 */
export type ActivationOutcome =
  | 'active'
  | 'already_funded'
  | 'pending_approval'
  | 'temporary_failure'

export interface ActivationResult {
  outcome: ActivationOutcome
  message: string
  requestId?: string
}

export function resolvePollarApiBase(override?: string): string {
  const raw = (override ?? process.env.POLLAR_SERVER_API_URL ?? DEFAULT_POLLAR_SERVER_API).replace(
    /\/$/,
    '',
  )
  if (raw.endsWith('/v3') || raw.endsWith('/v1')) return raw
  return `${raw}/v3`
}

export interface ProfileRow {
  stellar_public_key: string | null
  pollar_wallet_id: string | null
  wallet_provider: string | null
  wallet_status: string | null
}

export interface ActivateSupabaseClient {
  from(table: string): {
    select(columns: string): {
      eq(col: string, val: string): {
        single(): Promise<{ data: ProfileRow | null; error: Error | null }>
      }
    }
    update(row: Record<string, string | null>): {
      eq(col: string, val: string): Promise<{ error: Error | null }>
    }
  }
}

export interface ActivateHandlerDeps {
  /** Supabase client supplying `from()`. */
  supabase: ActivateSupabaseClient
  /** Fetch function (injectable for tests). */
  fetch: typeof globalThis.fetch
  /** Override for the Pollar server API base URL (tests). */
  pollarApiBase?: string
  /** Secret key (injectable so tests do not need env). */
  secretKey: string | undefined
  /** In-flight key registry (shared state; injectable per handler scope). */
  inFlight: Set<string>
}

/** Core activation logic, fully injectable for unit tests. */
export async function runActivation(
  userId: string,
  callerKey: string | null,
  deps: ActivateHandlerDeps,
): Promise<{ body: object; status: number }> {
  const { supabase, fetch: fetchFn, secretKey, inFlight } = deps

  // ── Derive target address from the authenticated profile ──
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('stellar_public_key, pollar_wallet_id, wallet_provider, wallet_status')
    .eq('id', userId)
    .single()

  if (profileError || !profile) {
    return {
      body: { error: 'Could not read wallet profile. Try again after connecting your wallet.' },
      status: 400,
    }
  }

  if (profile.wallet_provider !== 'pollar') {
    // The existing external-wallet path is preserved — activation is a no-op for
    // non-Pollar wallets and must not trigger a funding call.
    return {
      body: { error: 'Activation is only available for Pollar embedded wallets.' },
      status: 400,
    }
  }

  const profileKey = profile.stellar_public_key?.trim() ?? ''

  if (!STELLAR_PUBLIC_KEY.test(profileKey)) {
    return {
      body: {
        error:
          'No valid Stellar address is associated with your Pollar wallet. ' +
          'Complete wallet setup before activating.',
      },
      status: 400,
    }
  }

  // ── Optional caller-supplied key: validate ownership, refuse if mismatched ──
  // An unrelated address causes zero funding attempts.
  if (callerKey !== null && callerKey !== profileKey) {
    return {
      body: { error: 'The supplied address does not match your verified Pollar wallet.' },
      status: 403,
    }
  }

  // ── Idempotency: skip provider call when already active ──
  if (profile.wallet_status === 'active') {
    const result: ActivationResult = {
      outcome: 'already_funded',
      message: 'Wallet activation already completed',
    }
    return { body: result, status: 200 }
  }

  if (!secretKey) {
    return { body: { error: 'Pollar secret key is not configured' }, status: 500 }
  }

  // ── Concurrency guard: refuse a second in-flight request for the same key ──
  if (inFlight.has(profileKey)) {
    const result: ActivationResult = {
      outcome: 'temporary_failure',
      message: 'An activation is already in progress. Please wait a moment and retry.',
    }
    return { body: result, status: 429 }
  }

  inFlight.add(profileKey)
  try {
    const fundUrl = `${resolvePollarApiBase(deps.pollarApiBase)}/wallets/fund`

    const response = await fetchFn(fundUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-pollar-api-key': secretKey,
      },
      body: JSON.stringify({ publicKey: profileKey }),
    })

    const data = (await response.json().catch(() => null)) as
      | {
          status?: string
          error?: string
          message?: string
          code?: string
          content?: { publicKey?: string; requestId?: string }
        }
      | null

    // ── Provider says already funded ──
    const alreadyFunded = response.status === 409 || data?.code === 'WALLET_ALREADY_FUNDED'
    if (alreadyFunded) {
      const { error: writeError } = await supabase
        .from('profiles')
        .update({
          wallet_status: 'active',
          wallet_provider: 'pollar',
          stellar_public_key: profileKey,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)

      if (writeError) {
        // Provider succeeded — tell the caller so they can reconcile without
        // triggering another fund attempt.
        const result: ActivationResult = {
          outcome: 'already_funded',
          message:
            'Wallet is funded but the local profile could not be updated. ' +
            'Refresh to reconcile.',
        }
        return { body: result, status: 200 }
      }

      const result: ActivationResult = {
        outcome: 'already_funded',
        message: 'Wallet activation already completed',
      }
      return { body: result, status: 200 }
    }

    // ── Provider accepted; pending user approval ──
    if (response.status === 202) {
      const result: ActivationResult = {
        outcome: 'pending_approval',
        message:
          'Pollar opened the account-creation request. Approve it in the Pollar wallet to finish activation.',
        requestId: data?.content?.requestId,
      }
      return { body: result, status: 200 }
    }

    // ── Transient / unknown provider errors ──
    if (!response.ok) {
      const isTransient =
        response.status === 503 || response.status === 504 || response.status === 429
      const errorMessage =
        data?.error ??
        data?.message ??
        data?.code ??
        (response.status === 400
          ? 'Invalid Stellar public key'
          : response.status === 402
            ? 'Wallet activation requires funding'
            : response.status === 404
              ? 'Pollar does not recognize this wallet'
              : 'Failed to activate wallet')

      if (isTransient) {
        const result: ActivationResult = {
          outcome: 'temporary_failure',
          message: errorMessage,
        }
        return { body: result, status: response.status }
      }

      return { body: { error: errorMessage }, status: response.status }
    }

    // ── Provider success: update profile; reconcile on write failure ──
    const { error: writeError } = await supabase
      .from('profiles')
      .update({
        wallet_status: 'active',
        wallet_provider: 'pollar',
        stellar_public_key: profileKey,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)

    if (writeError) {
      // Provider call succeeded; local write failed. Return `active` with a
      // reconciliation note so the caller can prompt the user to refresh.
      const result: ActivationResult = {
        outcome: 'active',
        message:
          'Wallet activated by provider, but the local profile could not be saved. ' +
          'Refresh to reconcile your status.',
      }
      return { body: result, status: 200 }
    }

    const result: ActivationResult = {
      outcome: 'active',
      message: data?.message ?? 'Wallet activated',
    }
    return { body: result, status: 200 }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to activate wallet'
    const result: ActivationResult = {
      outcome: 'temporary_failure',
      message,
    }
    return { body: result, status: 500 }
  } finally {
    inFlight.delete(profileKey)
  }
}
