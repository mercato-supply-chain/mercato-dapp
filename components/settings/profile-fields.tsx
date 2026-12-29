'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LATAM_COUNTRIES, SECTORS } from '@/lib/constants'
import { useI18n } from '@/lib/i18n/provider'

export type ProfileDetails = {
  full_name: string
  company_name: string
  phone: string
  bio: string
  country: string
  sector: string
}

type ProfileFieldsProps = {
  userType: string
  value: ProfileDetails
  onChange: (patch: Partial<ProfileDetails>) => void
  onboarding?: boolean
  errors?: Partial<Record<keyof ProfileDetails, string>>
}

export function ProfileFields({ userType, value, onChange, onboarding, errors = {} }: ProfileFieldsProps) {
  const { messages: m } = useI18n()
  const s = m.settings
  const business = userType === 'pyme' || userType === 'supplier'
  const optional = onboarding && <span className="font-normal text-muted-foreground"> ({s.onboarding.optional})</span>
  const id = (field: keyof ProfileDetails) => onboarding ? `onb-${field === 'full_name' ? 'full-name' : field === 'company_name' ? 'company' : field}` : field
  const validation = (field: keyof ProfileDetails) => ({
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `${id(field)}-error` : undefined,
  })
  const errorMessage = (field: keyof ProfileDetails) => errors[field] && (
    <p id={`${id(field)}-error`} role="alert" className="text-sm text-red-800 dark:text-red-200">{errors[field]}</p>
  )
  const inputClass = 'h-12 rounded-xl px-4 aria-invalid:border-red-600'
  return (
    <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
      <div className="min-w-0 space-y-2">
        <Label htmlFor={id('full_name')}>{s.fullNameLabel}</Label>
        <Input id={id('full_name')} value={value.full_name} autoComplete="name"
          onChange={(e) => onChange({ full_name: e.target.value })} placeholder={s.fullNamePlaceholder}
          className={inputClass} required={onboarding} {...validation('full_name')} />
        {errorMessage('full_name')}
      </div>
      <div className="min-w-0 space-y-2">
        <Label htmlFor={id('company_name')}>{s.companyNameLabel}{!business && optional}</Label>
        <Input id={id('company_name')} value={value.company_name} autoComplete="organization"
          onChange={(e) => onChange({ company_name: e.target.value })} placeholder={s.companyNamePlaceholder}
          className={inputClass} required={onboarding && business} {...validation('company_name')} />
        {errorMessage('company_name')}
      </div>
      {business && (['country', 'sector'] as const).map((field) => {
        const country = field === 'country'
        const options = country ? LATAM_COUNTRIES : SECTORS
        const labels: Record<string, string> = country ? m.geo.countries : m.geo.sectors
        const label = country ? s.countryLabel : s.sectorLabel
        return (
          <div key={field} className="min-w-0 space-y-2">
            <Label htmlFor={id(field)}>{label}</Label>
            <Select value={value[field]} onValueChange={(v) => onChange({ [field]: v })} required={onboarding}>
              <SelectTrigger id={id(field)} className={inputClass} aria-label={label} {...validation(field)}>
                <SelectValue placeholder={country ? s.countryPlaceholder : s.sectorPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{labels[option.value] ?? option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errorMessage(field)}
          </div>
        )
      })}
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor={id('phone')}>{s.phoneLabel}{optional}</Label>
        <Input id={id('phone')} type="tel" autoComplete="tel" value={value.phone} className={inputClass}
          onChange={(e) => onChange({ phone: e.target.value })} placeholder={s.phonePlaceholder}
          aria-describedby={userType === 'investor' ? 'public-contact' : undefined} />
        {userType === 'investor' && <p id="public-contact" className="text-sm text-muted-foreground">{s.onboarding.investorContact}</p>}
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor={id('bio')}>{s.bioLabel}{optional}</Label>
        <Textarea id={id('bio')} value={value.bio} onChange={(e) => onChange({ bio: e.target.value })}
          placeholder={s.bioPlaceholder} rows={3} className="resize-y rounded-xl px-4 py-3 text-base md:text-sm" />
      </div>
    </div>
  )
}
