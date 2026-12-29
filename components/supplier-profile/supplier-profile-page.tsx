'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { useSupplierCompanies } from '@/hooks/use-supplier-companies'
import { useI18n } from '@/lib/i18n/provider'
import { SupplierProfileHero } from './supplier-profile-hero'
import { SupplierCompanyList } from './supplier-company-list'
import { SupplierCompanyDetails } from './supplier-company-details'
import { SupplierFirstCompany } from './supplier-first-company'
import { SupplierReferralCard } from './supplier-referral-card'
import { AddCompanyDialog } from './add-company-dialog'
import type { CompanyFieldsValues } from './supplier-company-fields'

export function SupplierProfilePage() {
  const { t } = useI18n()
  const sp = useSupplierCompanies()
  const [addCompanyOpen, setAddCompanyOpen] = useState(false)

  if (sp.isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
        <span role="status" className="sr-only">
          {t('common.loading')}
        </span>
      </div>
    )
  }

  const handleCreateCompany = async (fields: CompanyFieldsValues) => {
    try {
      return await sp.createCompany({
        company_name: fields.company_name,
        country: fields.country,
        sector: fields.sector,
        phone: fields.phone,
      })
    } catch (err) {
      const e = err as { message?: string; code?: string; details?: string; hint?: string }
      console.error('Error in handleCreateCompany:', e?.message ?? err, {
        code: e?.code,
        details: e?.details,
        hint: e?.hint,
      })
      throw err
    }
  }

  return (
    <>
      <div className="workspace-page space-y-8">
        <SupplierProfileHero companiesCount={sp.companies.length} />

        {sp.companies.length === 0 ? (
          <SupplierFirstCompany onCreate={handleCreateCompany} />
        ) : (
          <div className="grid items-start gap-6 xl:grid-cols-[18rem_minmax(0,1fr)]">
            <SupplierCompanyList
              companies={sp.companies}
              selectedId={sp.selectedCompanyId}
              onSelect={sp.setSelectedCompanyId}
              onAddCompany={() => setAddCompanyOpen(true)}
            />

            <div className="min-w-0 space-y-6 rounded-2xl border border-border/70 bg-card px-4 py-6 sm:px-6">
              {sp.selectedCompany ? (
                <>
                  <SupplierCompanyDetails
                    company={sp.selectedCompany}
                    form={sp.companyForm}
                    onChange={(patch) => sp.setCompanyForm((prev) => ({ ...prev, ...patch }))}
                    isSaving={sp.isSavingBio}
                    onSubmit={sp.handleSaveCompany}
                  />
                  <SupplierReferralCard companyId={sp.selectedCompany.id} />
                </>
              ) : null}
            </div>
          </div>
        )}

        <p className="text-center text-sm text-muted-foreground">
          {t('supplierProfile.footerHint')}{' '}
          <Link
            href="/settings"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {t('supplierProfile.settingsLink')}
          </Link>
        </p>
      </div>

      <AddCompanyDialog
        addCompanyOpen={addCompanyOpen}
        onAddCompanyOpenChange={setAddCompanyOpen}
        onCreateCompany={handleCreateCompany}
      />
    </>
  )
}
