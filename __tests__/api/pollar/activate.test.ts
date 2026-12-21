import { describe, it, expect } from 'bun:test'
import {
  runActivation,
  type ActivateHandlerDeps,
  type ActivationOutcome,
  type ActivationResult,
  type ProfileRow,
} from '@/lib/pollar/activation'

// ─────────────────────────────────────────────────────────────────────────────
// Fixtures
// ─────────────────────────────────────────────────────────────────────────────

const USER_ID = 'user-abc-123'
const POLLAR_KEY = 'GABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUVW'
const UNRELATED_KEY = 'GDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const SECRET = 'pollar-secret-key'

function makeProfile(overrides: Partial<ProfileRow> = {}): ProfileRow {
  return {
    stellar_public_key: POLLAR_KEY,
    pollar_wallet_id: 'wid-1',
    wallet_provider: 'pollar',
    wallet_status: 'pending',
    ...overrides,
  }
}

type UpdateCalled = { count: number; lastRow: Record<string, string | null> | null }

function makeSupabase(
  profile: ProfileRow | null,
  profileError: Error | null = null,
  updateError: Error | null = null,
  updateTracking: UpdateCalled = { count: 0, lastRow: null },
): ActivateHandlerDeps['supabase'] {
  return {
    auth: {
      async getUser() {
        return { data: { user: { id: USER_ID } }, error: null }
      },
    },
    from(_table: string) {
      return {
        select(_columns: string) {
          return {
            eq(_col: string, _val: string) {
              return {
                async single() {
                  return { data: profile, error: profileError }
                },
              }
            },
          }
        },
        update(row: Record<string, string | null>) {
          updateTracking.count += 1
          updateTracking.lastRow = row
          return {
            eq(_col: string, _val: string) {
              return Promise.resolve({ error: updateError })
            },
          }
        },
      }
    },
  }
}

/** Fake fetch that always returns the given status and optional body. */
function fakeFetch(
  status: number,
  body: object | null = null,
): typeof globalThis.fetch {
  return async (_url, _opts) => {
    return {
      status,
      ok: status >= 200 && status < 300,
      json: async () => body,
    } as Response
  }
}

function deps(
  overrides: Partial<ActivateHandlerDeps> & { supabase: ActivateHandlerDeps['supabase'] },
): ActivateHandlerDeps {
  return {
    fetch: fakeFetch(200, { status: 'active' }),
    pollarApiBase: 'https://fake-pollar.test/v3',
    secretKey: SECRET,
    inFlight: new Set<string>(),
    ...overrides,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Tests
// ─────────────────────────────────────────────────────────────────────────────

describe('runActivation', () => {
  describe('profile resolution', () => {
    it('rejects when the profile row is missing', async () => {
      const sb = makeSupabase(null, new Error('not found'))
      const result = await runActivation(USER_ID, null, deps({ supabase: sb }))
      expect(result.status).toBe(400)
      expect((result.body as { error: string }).error).toMatch(/wallet profile/)
    })

    it('rejects non-Pollar wallet provider', async () => {
      const sb = makeSupabase(makeProfile({ wallet_provider: 'stellar-wallets-kit' }))
      const result = await runActivation(USER_ID, null, deps({ supabase: sb }))
      expect(result.status).toBe(400)
      expect((result.body as { error: string }).error).toMatch(/Pollar embedded/)
    })

    it('rejects a profile with no valid Stellar key', async () => {
      const sb = makeSupabase(makeProfile({ stellar_public_key: null }))
      const result = await runActivation(USER_ID, null, deps({ supabase: sb }))
      expect(result.status).toBe(400)
      expect((result.body as { error: string }).error).toMatch(/No valid Stellar address/)
    })
  })

  describe('ownership verification — zero funding attempts for unrelated addresses', () => {
    it('refuses when caller-supplied key differs from profile key', async () => {
      const updateTracking: UpdateCalled = { count: 0, lastRow: null }
      let fetchCalls = 0
      const sb = makeSupabase(makeProfile(), null, null, updateTracking)
      const trackingFetch: typeof globalThis.fetch = async (_url, _opts) => {
        fetchCalls += 1
        return { status: 200, ok: true, json: async () => ({}) } as Response
      }

      const result = await runActivation(USER_ID, UNRELATED_KEY, deps({ supabase: sb, fetch: trackingFetch }))

      expect(result.status).toBe(403)
      expect((result.body as { error: string }).error).toMatch(/does not match/)
      // No funding attempt must have been made.
      expect(fetchCalls).toBe(0)
      expect(updateTracking.count).toBe(0)
    })
  })

  describe('idempotency', () => {
    it('returns already_funded immediately when profile wallet_status is active, without calling the provider', async () => {
      let fetchCalls = 0
      const sb = makeSupabase(makeProfile({ wallet_status: 'active' }))
      const trackingFetch: typeof globalThis.fetch = async () => {
        fetchCalls += 1
        return { status: 200, ok: true, json: async () => ({}) } as Response
      }

      const result = await runActivation(USER_ID, null, deps({ supabase: sb, fetch: trackingFetch }))
      const body = result.body as ActivationResult

      expect(result.status).toBe(200)
      expect(body.outcome).toBe<ActivationOutcome>('already_funded')
      expect(fetchCalls).toBe(0)
    })
  })

  describe('concurrency guard — repeated and concurrent attempts', () => {
    it('refuses a concurrent attempt for the same key', async () => {
      const inFlight = new Set<string>([POLLAR_KEY])
      const sb = makeSupabase(makeProfile())

      const result = await runActivation(USER_ID, null, deps({ supabase: sb, inFlight }))
      const body = result.body as ActivationResult

      expect(result.status).toBe(429)
      expect(body.outcome).toBe<ActivationOutcome>('temporary_failure')
      expect(body.message).toMatch(/already in progress/)
    })

    it('clears the in-flight entry after a successful activation', async () => {
      const inFlight = new Set<string>()
      const sb = makeSupabase(makeProfile())
      const fetchImpl = fakeFetch(200, { status: 'active' })

      await runActivation(USER_ID, null, deps({ supabase: sb, fetch: fetchImpl, inFlight }))

      expect(inFlight.has(POLLAR_KEY)).toBe(false)
    })

    it('clears the in-flight entry even when the provider fetch throws', async () => {
      const inFlight = new Set<string>()
      const sb = makeSupabase(makeProfile())
      const throwingFetch: typeof globalThis.fetch = async () => {
        throw new Error('Network error')
      }

      await runActivation(USER_ID, null, deps({ supabase: sb, fetch: throwingFetch, inFlight }))

      expect(inFlight.has(POLLAR_KEY)).toBe(false)
    })
  })

  describe('provider outcome handling', () => {
    it('returns active outcome on provider 200', async () => {
      const sb = makeSupabase(makeProfile())
      const result = await runActivation(USER_ID, null, deps({ supabase: sb }))
      const body = result.body as ActivationResult

      expect(result.status).toBe(200)
      expect(body.outcome).toBe<ActivationOutcome>('active')
    })

    it('returns already_funded on provider 409', async () => {
      const sb = makeSupabase(makeProfile())
      const result = await runActivation(
        USER_ID,
        null,
        deps({ supabase: sb, fetch: fakeFetch(409, { code: 'WALLET_ALREADY_FUNDED' }) }),
      )
      const body = result.body as ActivationResult

      expect(result.status).toBe(200)
      expect(body.outcome).toBe<ActivationOutcome>('already_funded')
    })

    it('returns already_funded when code is WALLET_ALREADY_FUNDED even on non-409', async () => {
      const sb = makeSupabase(makeProfile())
      const result = await runActivation(
        USER_ID,
        null,
        deps({ supabase: sb, fetch: fakeFetch(200, { code: 'WALLET_ALREADY_FUNDED' }) }),
      )
      const body = result.body as ActivationResult

      expect(body.outcome).toBe<ActivationOutcome>('already_funded')
    })

    it('returns pending_approval on provider 202', async () => {
      const sb = makeSupabase(makeProfile())
      const result = await runActivation(
        USER_ID,
        null,
        deps({
          supabase: sb,
          fetch: fakeFetch(202, { content: { requestId: 'req-xyz' } }),
        }),
      )
      const body = result.body as ActivationResult

      expect(result.status).toBe(200)
      expect(body.outcome).toBe<ActivationOutcome>('pending_approval')
      expect(body.requestId).toBe('req-xyz')
    })

    it('returns temporary_failure on provider 503', async () => {
      const sb = makeSupabase(makeProfile())
      const result = await runActivation(
        USER_ID,
        null,
        deps({ supabase: sb, fetch: fakeFetch(503, { error: 'Service unavailable' }) }),
      )
      const body = result.body as ActivationResult

      expect(result.status).toBe(503)
      expect(body.outcome).toBe<ActivationOutcome>('temporary_failure')
    })

    it('returns temporary_failure when fetch throws a network error', async () => {
      const sb = makeSupabase(makeProfile())
      const throwingFetch: typeof globalThis.fetch = async () => {
        throw new Error('Network error')
      }
      const result = await runActivation(
        USER_ID,
        null,
        deps({ supabase: sb, fetch: throwingFetch }),
      )
      const body = result.body as ActivationResult

      expect(result.status).toBe(500)
      expect(body.outcome).toBe<ActivationOutcome>('temporary_failure')
    })

    it('surfaces a non-transient provider error without an outcome wrapper', async () => {
      const sb = makeSupabase(makeProfile())
      const result = await runActivation(
        USER_ID,
        null,
        deps({
          supabase: sb,
          fetch: fakeFetch(404, { error: 'Wallet not found' }),
        }),
      )

      expect(result.status).toBe(404)
      // Non-transient errors return { error } not { outcome }
      expect((result.body as { error: string }).error).toMatch(/not recognize|not found/i)
    })
  })

  describe('provider-success with failed local write — reconciliation', () => {
    it('returns active outcome even when the profile update fails after provider success', async () => {
      const updateTracking: UpdateCalled = { count: 0, lastRow: null }
      const sb = makeSupabase(
        makeProfile(),
        null,
        new Error('DB write failure'),
        updateTracking,
      )
      const result = await runActivation(USER_ID, null, deps({ supabase: sb }))
      const body = result.body as ActivationResult

      expect(result.status).toBe(200)
      expect(body.outcome).toBe<ActivationOutcome>('active')
      expect(body.message).toMatch(/Refresh to reconcile/)
      // Provider call must still have happened exactly once.
      expect(updateTracking.count).toBe(1)
    })

    it('returns already_funded with reconciliation hint when provider 409 write fails', async () => {
      const updateTracking: UpdateCalled = { count: 0, lastRow: null }
      const sb = makeSupabase(
        makeProfile(),
        null,
        new Error('DB write failure'),
        updateTracking,
      )
      const result = await runActivation(
        USER_ID,
        null,
        deps({ supabase: sb, fetch: fakeFetch(409, { code: 'WALLET_ALREADY_FUNDED' }) }),
      )
      const body = result.body as ActivationResult

      expect(result.status).toBe(200)
      expect(body.outcome).toBe<ActivationOutcome>('already_funded')
      expect(body.message).toMatch(/Refresh to reconcile/)
      expect(updateTracking.count).toBe(1)
    })
  })

  describe('missing secret key', () => {
    it('returns 500 when POLLAR_SECRET_KEY is not set', async () => {
      const sb = makeSupabase(makeProfile())
      const result = await runActivation(USER_ID, null, {
        supabase: sb,
        fetch: fakeFetch(200),
        pollarApiBase: 'https://fake-pollar.test/v3',
        secretKey: undefined,
        inFlight: new Set(),
      })

      expect(result.status).toBe(500)
      expect((result.body as { error: string }).error).toMatch(/secret key/)
    })
  })
})
