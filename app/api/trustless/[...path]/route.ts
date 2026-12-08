import type { NextRequest } from 'next/server'
import { requireAdmin, requireAuth } from '@/lib/api/route-auth'
import { isLikelyStellarContractId } from '@/lib/defindex/stellar-address'
import { getAppStellarNetwork } from '@/lib/stellar/network-config'

const contractLookup = 'helper/get-escrow-by-contract-ids'
const operations = new Map<string, 'public' | 'user' | 'admin'>([
  [`GET ${contractLookup}`, 'public'],
  ['GET helper/get-escrows-by-signer', 'admin'],
  ['GET helper/get-multiple-escrow-balance', 'user'],
  ['POST helper/send-transaction', 'user'],
  ['POST deployer/multi-release', 'admin'],
  ['PUT escrow/multi-release/update-escrow', 'admin'],
  ['POST escrow/multi-release/change-milestone-status', 'user'],
  ['POST escrow/multi-release/approve-milestone', 'user'],
  ['POST escrow/multi-release/fund-escrow', 'user'],
  ['POST escrow/multi-release/release-milestone-funds', 'admin'],
  ['POST escrow/multi-release/dispute-milestone', 'user'],
  ['POST escrow/multi-release/resolve-milestone-dispute', 'admin'],
])

type Context = { params: Promise<{ path: string[] }> }

async function trustlessErrorMessage(response: Response): Promise<string> {
  const fallback = 'Trustless Work rejected the request'
  const text = await response.text()
  if (!text.trim()) return fallback
  try {
    const body = JSON.parse(text) as { message?: unknown; error?: unknown }
    const message = [body.message, body.error].find(
      (value): value is string => typeof value === 'string' && value.trim().length > 0,
    )
    if (message) return message.replace(/\s+/g, ' ').trim().slice(0, 300)
  } catch {
    // Trustless Work sometimes returns plain text.
  }
  const plain = text.replace(/\s+/g, ' ').trim()
  if (!plain || plain.startsWith('<')) return fallback
  return plain.slice(0, 300)
}

async function forward(request: NextRequest, context: Context) {
  const { path } = await context.params
  const endpoint = path.join('/')
  const access = operations.get(`${request.method} ${endpoint}`)
  if (!access) return Response.json({ error: 'Unknown escrow operation' }, { status: 404 })

  const query = request.nextUrl.searchParams
  if (access === 'public') {
    // Public deal pages only need an exact contract lookup. Never forward an unfiltered query.
    const ids = query.getAll('contractIds[]')
    const onlyIds = [...query.keys()].every(key => key === 'contractIds[]')
    if (!onlyIds || !ids.length || !ids.every(isLikelyStellarContractId)) {
      return Response.json({ error: 'Expected escrow contract IDs' }, { status: 400 })
    }
  } else {
    const auth = access === 'admin' ? await requireAdmin() : await requireAuth()
    if (!auth.ok) return auth.response
  }
  if (request.method !== 'GET' && request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return Response.json({ error: 'Expected JSON' }, { status: 415 })
  }

  const mainnet = getAppStellarNetwork() === 'mainnet'
  const apiKey = process.env.TRUSTLESS_API_KEY?.trim() ||
    (!mainnet && process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY?.trim())
  if (!apiKey) return Response.json({ error: 'Trustless Work is not configured' }, { status: 503 })

  const origin = mainnet ? 'https://api.trustlesswork.com' : 'https://dev.api.trustlesswork.com'
  const url = new URL(endpoint, origin)
  url.search = query.toString()
  try {
    const response = await fetch(url, {
      method: request.method,
      headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
      body: request.method === 'GET' ? undefined : await request.text(),
      redirect: 'error',
      cache: 'no-store',
    })
    if (!response.ok) {
      return Response.json(
        { error: await trustlessErrorMessage(response) },
        { status: response.status },
      )
    }
    return Response.json(await response.json(), { status: response.status, headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return Response.json({ error: 'Trustless Work is unavailable' }, { status: 502 })
  }
}

export { forward as GET, forward as POST, forward as PUT }
