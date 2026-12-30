import { NextResponse } from 'next/server'
import { getRwaConfig } from '@/lib/rwa/config'
import { confirmRedemption } from '@/lib/rwa/redemption'
import { redeemPositionSchema } from '@/lib/rwa/schemas'
import { handleRwaRoute, parseJsonBody, requireRwaAdmin } from '@/lib/rwa/route'
import { createServiceClient } from '@/lib/supabase/service'

export async function POST(request: Request) {
  const auth = await requireRwaAdmin()
  if (!auth.ok) return auth.response

  return handleRwaRoute(async () => {
    const input = await parseJsonBody(request, redeemPositionSchema)
    const config = getRwaConfig()
    if (!config.registryContractId) {
      return NextResponse.json(
        { ok: false, error: 'RWA registry contract is not configured' },
        { status: 409 },
      )
    }
    const settlementId = await confirmRedemption(createServiceClient(), config, input)
    return NextResponse.json(
      { ok: true, settlementId },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  })
}
