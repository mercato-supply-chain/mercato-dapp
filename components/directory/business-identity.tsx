import { BriefcaseBusiness, MapPin } from 'lucide-react'
import { SupplierLogo } from '@/components/suppliers/supplier-logo'
import { getCountryLabel, getSectorLabel } from '@/lib/constants'
import type { Messages } from '@/lib/i18n/dictionaries'
import { cn } from '@/lib/utils'

export type Business = {
  id: string
  company_name: string | null
  country: string | null
  sector: string | null
  verified?: boolean | null
  bio: string | null
  full_name?: string | null
  contact_name?: string | null
  logo_url?: string | null
}

export function businessName(row: Business, fallback: string) {
  return row.company_name || row.full_name || row.contact_name || fallback
}

export function countryName(country: string, m: Messages) {
  return m.geo.countries[country as keyof typeof m.geo.countries] ?? getCountryLabel(country)
}

export function sectorName(sector: string, m: Messages) {
  return m.geo.sectors[sector as keyof typeof m.geo.sectors] ?? getSectorLabel(sector)
}

const colors = [
  'bg-[#e1f3ea] text-pine',
  'bg-[#f7edda] text-[#805114]',
  'bg-[#e2edf7] text-[#2c5779]',
  'bg-[#f6e6df] text-[#8a4935]',
  'bg-[#ede9f7] text-[#5b4c82]',
]

export function BusinessMark({ row, name, large }: { row: Business; name: string; large?: boolean }) {
  if (row.logo_url) {
    return <SupplierLogo logoUrl={row.logo_url} companyName={name} size={large ? 'lg' : 'md'} className="bg-white" />
  }
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const colorIndex = [...row.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % colors.length
  return (
    <span aria-hidden className={cn(
      'grid shrink-0 place-items-center font-semibold tracking-tight',
      large ? 'size-16 rounded-2xl text-2xl sm:size-20' : 'size-12 rounded-xl text-lg',
      colors[colorIndex],
    )}>
      {initials}
    </span>
  )
}

export function BusinessLocation({ row, messages }: { row: Business; messages: Messages }) {
  if (!row.sector && !row.country) return null
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
      {row.country && <span className="inline-flex items-center gap-1.5">
        <MapPin size={15} aria-hidden />{countryName(row.country, messages)}
      </span>}
      {row.sector && <span className="inline-flex items-center gap-1.5">
        <BriefcaseBusiness size={15} aria-hidden />{sectorName(row.sector, messages)}
      </span>}
    </div>
  )
}
