import { cache } from 'react'
import { createServiceClient } from '@/lib/supabase/service'
import type { Supplier } from '@/lib/suppliers/directory-utils'

const COMPANY_COLUMNS = 'id, company_name, bio, categories, verified, country, sector, logo_url'

const DETAIL_COLUMNS =
  'id, owner_id, company_name, bio, full_name, contact_name, categories, verified, country, sector, logo_url'

export type PublicSupplierCompany = {
  id: string
  company_name: string
  bio: string | null
  categories: string[] | null
  verified: boolean
  country: string | null
  sector: string | null
  logo_url: string | null
}

export type PublicSupplierDetail = PublicSupplierCompany & {
  owner_id: string
  full_name: string | null
  contact_name: string | null
}

/** All public supplier companies (table rows + any ids referenced on deals). */
export async function fetchPublicSupplierCompanies(): Promise<PublicSupplierCompany[]> {
  const supabase = createServiceClient()

  const [companiesRes, dealsRes] = await Promise.all([
    supabase.from('supplier_companies').select(COMPANY_COLUMNS).order('company_name'),
    supabase.from('deals').select('supplier_id').not('supplier_id', 'is', null),
  ])

  if (companiesRes.error) throw companiesRes.error
  if (dealsRes.error) throw dealsRes.error

  const byId = new Map<string, PublicSupplierCompany>()
  for (const row of companiesRes.data ?? []) {
    byId.set(row.id, {
      id: row.id,
      company_name: row.company_name ?? '',
      bio: row.bio ?? null,
      categories: row.categories ?? null,
      verified: row.verified ?? false,
      country: row.country ?? null,
      sector: row.sector ?? null,
      logo_url: row.logo_url ?? null,
    })
  }

  const missingFromDeals = [
    ...new Set(
      (dealsRes.data ?? [])
        .map((d) => d.supplier_id)
        .filter((id): id is string => Boolean(id) && !byId.has(id)),
    ),
  ]

  if (missingFromDeals.length > 0) {
    const { data: extra, error } = await supabase
      .from('supplier_companies')
      .select(COMPANY_COLUMNS)
      .in('id', missingFromDeals)
    if (error) throw error
    for (const row of extra ?? []) {
      byId.set(row.id, {
        id: row.id,
        company_name: row.company_name ?? '',
        bio: row.bio ?? null,
        categories: row.categories ?? null,
        verified: row.verified ?? false,
        country: row.country ?? null,
        sector: row.sector ?? null,
        logo_url: row.logo_url ?? null,
      })
    }
  }

  return [...byId.values()]
}

export async function fetchPublicSuppliers(): Promise<Supplier[]> {
  const companies = await fetchPublicSupplierCompanies()
  return companies.toSorted((a, b) => {
    if (a.verified !== b.verified) return a.verified ? -1 : 1
    return a.company_name.localeCompare(b.company_name)
  })
}

/** Single supplier for the public profile page. */
export async function fetchPublicSupplier(id: string): Promise<PublicSupplierDetail | null> {
  const supabase = createServiceClient()
  const { data: company, error } = await supabase
    .from('supplier_companies')
    .select(DETAIL_COLUMNS)
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return company as PublicSupplierDetail | null
}

export const getPublicSupplier = cache(fetchPublicSupplier)
