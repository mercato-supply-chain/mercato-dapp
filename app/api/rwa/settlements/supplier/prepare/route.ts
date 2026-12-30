import { NextResponse } from 'next/server'
import { getAssetByAssetId } from '@/lib/rwa/db'
import { RwaError, RWA_ERROR_CODES as codes } from '@/lib/rwa/errors'
import { createRwaDependencies, handleRwaRoute, parseJsonBody, requireRwaAdmin } from '@/lib/rwa/route'
import { supplierSettlementSchema } from '@/lib/rwa/schemas'
import { buildAssembledSorobanInvoke } from '@/lib/stellar/build-soroban-invoke'

export async function POST(request: Request) {
  const auth = await requireRwaAdmin()
  if (!auth.ok) return auth.response

  return handleRwaRoute(async () => {
    const { assetId } = await parseJsonBody(request, supplierSettlementSchema)
    const { config, supabase } = createRwaDependencies()
    const pool = await getAssetByAssetId(supabase, config.network, assetId)
    if (!config.enabled || !config.registryAdminAddress ||
        pool?.registry_contract_id !== config.registryContractId ||
        pool.token_contract_id !== config.usdcSacAddress || pool.lifecycle !== 'ready_to_settle') {
      throw new RwaError(codes.ASSET_NOT_OPEN, 'Pool is not ready for settlement')
    }
    const unsignedXdr = await buildAssembledSorobanInvoke({
      sourceAddress: config.registryAdminAddress,
      contractId: pool.funding_pool_contract_id,
      functionName: 'settle',
      args: [],
      network: config.network,
      rpcUrl: config.rpcUrl,
    })
    return NextResponse.json({ unsignedXdr, signer: config.registryAdminAddress })
  })
}
