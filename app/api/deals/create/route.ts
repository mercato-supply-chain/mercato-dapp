import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { PLATFORM_FEE_PERCENT } from '@/lib/deals/fees'
import { orderTotal, parseDealOrderInput, payableSupplierAddress } from '@/lib/deals/order-fields'
import { calculateYieldAPR } from '@/lib/yield'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json().catch(() => null)) as {
    supplierId?: string
    productName?: string
    description?: string | null
    quantity?: number
    unitPrice?: number
    termDays?: number
    fundingWindowDays?: number
    supplierName?: string
    yieldBonusApr?: number
  } | null
  const parsed = parseDealOrderInput(body)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 })
  }
  const order = parsed.value

  const { data: profile } = await supabase
    .from('profiles')
    .select('user_type')
    .eq('id', user.id)
    .single()

  if (profile?.user_type !== 'pyme') {
    return NextResponse.json({ error: 'Only PyME users can create deals' }, { status: 403 })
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
    body?.yieldBonusApr != null && Number.isFinite(Number(body.yieldBonusApr))
      ? Math.max(0, Number(body.yieldBonusApr))
      : 0
  const effectiveAPR = calculateYieldAPR(order.termDays, totalAmount) + yieldBonusApr

  const { data: ownerProfile } = await supabase
    .from('profiles')
    .select('email')
    .eq('id', company.owner_id)
    .single()

  const fundingExpiresAt = new Date(
    Date.now() + order.fundingWindowDays * 24 * 60 * 60 * 1000,
  ).toISOString()

  const { data: deal, error: dealError } = await supabase
    .from('deals')
    .insert({
      pyme_id: user.id,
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
      status: 'seeking_funding',
      supplier_id: order.supplierId,
      supplier_name: order.supplierName || company.company_name || order.productName,
      supplier_email: ownerProfile?.email ?? null,
      supplier_contact: null,
      platform_fee: PLATFORM_FEE_PERCENT,
      funding_window_days: order.fundingWindowDays,
      funding_expires_at: fundingExpiresAt,
      extension_count: 0,
      repayment_status: 'none',
    })
    .select('id')
    .single()

  if (dealError) {
    return NextResponse.json({ error: dealError.message }, { status: 500 })
  }

  return NextResponse.json({ id: deal.id })
}
