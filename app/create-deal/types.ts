export type PayableSupplier = {
  id: string
  company_name: string
  bio: string | null
  address: string
  logo_url: string | null
  sector: string | null
  country: string | null
  verified: boolean
}

export interface CreateDealFormData {
  supplierId: string
  supplierName: string
  productName: string
  description: string
  quantity: string
  unitPrice: string
  term: string
  fundingWindowDays: string
}

export const DEFAULT_FORM_DATA: CreateDealFormData = {
  supplierId: '',
  supplierName: '',
  productName: '',
  description: '',
  quantity: '',
  unitPrice: '',
  term: '60',
  fundingWindowDays: '7',
}
