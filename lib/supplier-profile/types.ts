export type SupplierCompany = {
  id: string
  company_name: string | null
  bio: string | null
  country: string | null
  sector: string | null
  phone: string | null
  logo_url: string | null
  website: string | null
  address: string | null
  categories: string[] | null
}

export type CompanyFormState = {
  bio: string
  country: string
  sector: string
  phone: string
  website: string
  address: string
  logo_url: string
  categories: string[]
}
