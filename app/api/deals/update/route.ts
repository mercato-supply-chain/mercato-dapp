import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { PLATFORM_FEE_PERCENT } from '@/lib/deals/fees'
import { isDealFundingExpired } from '@/lib/deals'
import { buildDealReopenUpdate } from '@/lib/deals/reopen'
import { orderTotal, parseDealOrderInput, payableSupplierAddress } from '@/lib/deals/order-fields'
import { calculateYieldAPR } from '@/lib/yield'

export const dynamic = 'force-dynamic'

type UpdateDealBody = {
  dealId?: string
  supplierId?: string
  productName?: string
  quantity?: number
  unitPrice?: number
  termDays?: number
  fundingWindowDays?: number
  description?: string | null
  supplierName?: string
  yieldBonusApr?: number
  previousFundingWindowDays?: number | null
  action?: 'update' | 'reopen'
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value > 0
}

export async function PATCH(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json().catch(() => null)) as UpdateDealBody | null
  if (!body?.dealId) {
    return NextResponse.json({ error: 'dealId is required' }, { status: 400 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('user_type')
    .eq('id', user.id)
    .single()

  const isAdmin = profile?.user_type === 'admin'
  const isPyme = profile?.user_type === 'pyme'

  if (!isAdmin && !isPyme) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  if (body.action === 'reopen') {
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const fundingWindowDays = Number(body.fundingWindowDays)
    if (!isPositiveInteger(fundingWindowDays)) {
      return NextResponse.json({ error: 'fundingWindowDays must be a positive integer' }, { status: 400 })
    }

    const { data: existingDeal, error: existingError } = await supabase
      .from('deals')
      .select(
        'id, pyme_id, status, investor_id, funded_at, funding_window_days, funding_expires_at, extension_count, reopen_count, last_reopened_at, last_reopened_by, reopen_history'
      )
      .eq('id', body.dealId)
      .single()

    if (existingError || !existingDeal) {
      return NextResponse.json({ error: 'Deal not found' }, { status: 404 })
    }

    const funded = existingDeal.investor_id || existingDeal.funded_at
    if (
      funded ||
      existingDeal.status !== 'seeking_funding' ||
      !isDealFundingExpired(existingDeal)
    ) {
      return NextResponse.json(
        { error: 'Only expired opportunities that are not fully funded can be reopened' },
        { status: 400 },
      )
    }

    const lockedFields = [
      'productId',
      'supplierId',
      'quantity',
      'termDays',
      'yieldBonusApr',
      'supplierName',
      'supplierContact',
    ]
    for (const field of lockedFields) {
      if (body[field as keyof UpdateDealBody] != null) {
        return NextResponse.json(
          { error: `Field ${field} cannot be modified during reopen` },
          { status: 400 },
        )
      }
    }

    const updatePayload: Record<string, unknown> = buildDealReopenUpdate(
      existingDeal,
      fundingWindowDays,
      user.id,
    )

    if (body.description != null) {
      updatePayload.description = body.description.trim()
    }

    const { data: updated, error: dealError } = await supabase
      .from('deals')
      .update(updatePayload)
      .eq('id', body.dealId)
      .eq('status', 'seeking_funding')
      .is('investor_id', null)
      .is('funded_at', null)
      .select('id')
      .single()

    if (dealError || !updated) {
      return NextResponse.json({ error: 'Deal could not be reopened' }, { status: 400 })
    }

    return NextResponse.json({ id: updated.id, reopened: true })
  }

  const parsed = parseDealOrderInput(body)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 })
  }
  const order = parsed.value
  const fundingWindowDays = order.fundingWindowDays

  const { data: existingDeal, error: existingError } = await supabase
    .from('deals')
    .select('id, pyme_id, status, investor_id, funded_at, funding_window_days')
    .eq('id', body.dealId)
    .single()

  if (existingError || !existingDeal) {
    return NextResponse.json({ error: 'Deal not found' }, { status: 404 })
  }

  if (existingDeal.status !== 'seeking_funding' || existingDeal.investor_id || existingDeal.funded_at) {
    return NextResponse.json({ error: 'Deal is no longer editable' }, { status: 400 })
  }

  if (!isAdmin && existingDeal.pyme_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data: company, error: companyError } = await supabase
    .from('supplier_companies')
    .select('id, address, owner_id, company_name, sector')
    .eq('id', order.supplierId)
    .single()

  if (companyError || !company) {
    return NextResponse.json({ error: 'Supplier company not found' }, { status: 400 })
  }

  if (!payableSupplierAddress(company.address)) {
    return NextResponse.json(
      { error: 'Supplier does not have a Stellar wallet ready to receive payment' },
      { status: 400 },
    )
  }

  const totalAmount = orderTotal(order.quantity, order.unitPrice)
  const yieldBonusApr =
    body.yieldBonusApr != null && Number.isFinite(Number(body.yieldBonusApr))
      ? Math.max(0, Number(body.yieldBonusApr))
      : 0
  const effectiveAPR = calculateYieldAPR(order.termDays, totalAmount) + yieldBonusApr

  const { data: ownerProfile } = await supabase
    .from('profiles')
    .select('email')
    .eq('id', company.owner_id)
    .single()

  const nowIso = new Date().toISOString()
  const previousWindow =
    body.previousFundingWindowDays ?? existingDeal.funding_window_days ?? null
  const windowChanged = previousWindow == null || previousWindow !== fundingWindowDays

  const updatePayload: Record<string, unknown> = {
    title: order.productName,
    description: order.description || order.productName,
    product_id: null,
    product_name: order.productName,
    product_quantity: order.quantity,
    product_unit_price: order.unitPrice,
    amount: totalAmount,
    term_days: order.termDays,
    interest_rate: effectiveAPR,
    yield_bonus_apr: yieldBonusApr,
    category: company.sector?.trim() || 'general',
    supplier_id: order.supplierId,
    supplier_name: order.supplierName || company.company_name || order.productName,
    supplier_email: ownerProfile?.email ?? null,
    supplier_contact: null,
    platform_fee: PLATFORM_FEE_PERCENT,
    funding_window_days: fundingWindowDays,
    updated_at: nowIso,
  }

  if (windowChanged) {
    updatePayload.funding_expires_at = new Date(
      Date.now() + fundingWindowDays * 24 * 60 * 60 * 1000,
    ).toISOString()
  }

  let query = supabase
    .from('deals')
    .update(updatePayload)
    .eq('id', body.dealId)
    .eq('status', 'seeking_funding')
    .is('investor_id', null)
    .is('funded_at', null)

  if (!isAdmin) {
    query = query.eq('pyme_id', user.id)
  }

  const { data: updated, error: dealError } = await query.select('id').single()

  if (dealError || !updated) {
    return NextResponse.json({ error: 'Deal is no longer editable' }, { status: 400 })
  }

  return NextResponse.json({ id: updated.id })
}
