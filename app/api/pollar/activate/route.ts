import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  runActivation,
  type ActivationOutcome,
  type ActivationResult,
  type ActivateHandlerDeps,
} from '@/lib/pollar/activation'

export { type ActivationOutcome, type ActivationResult }

export const dynamic = 'force-dynamic'

/** In-process guard shared by all real HTTP requests. */
const sharedInFlight = new Set<string>()

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const payload = (await request.json().catch(() => null)) as
    | { publicKey?: unknown }
    | null
  const callerKey =
    typeof payload?.publicKey === 'string' ? payload.publicKey.trim() : null

  const { body, status } = await runActivation(user.id, callerKey, {
    supabase: supabase as unknown as ActivateHandlerDeps['supabase'],
    fetch: globalThis.fetch,
    secretKey: process.env.POLLAR_SECRET_KEY,
    inFlight: sharedInFlight,
  })

  return NextResponse.json(body, { status })
}
