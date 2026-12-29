'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useI18n } from '@/lib/i18n/provider'
import { toast } from 'sonner'
import { SupplierCompanyFields, type CompanyFieldsValues } from './supplier-company-fields'

const EMPTY_COMPANY: CompanyFieldsValues = {
  company_name: '',
  phone: '',
  country: '',
  sector: '',
}

type AddCompanyDialogProps = {
  addCompanyOpen: boolean
  onAddCompanyOpenChange: (open: boolean) => void
  onCreateCompany: (payload: CompanyFieldsValues) => Promise<boolean>
}

export function AddCompanyDialog({
  addCompanyOpen,
  onAddCompanyOpenChange,
  onCreateCompany,
}: AddCompanyDialogProps) {
  const { t } = useI18n()
  const [companyFields, setCompanyFields] = useState<CompanyFieldsValues>(EMPTY_COMPANY)
  const [companySaving, setCompanySaving] = useState(false)

  const resetCompanyForm = () => setCompanyFields(EMPTY_COMPANY)

  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!companyFields.company_name.trim()) return
    setCompanySaving(true)
    try {
      const ok = await onCreateCompany(companyFields)
      if (ok) {
        toast.success(t('supplierProfile.toastCompanyAdded'))
        onAddCompanyOpenChange(false)
        resetCompanyForm()
      }
    } catch (err) {
      const e = err as { message?: string; code?: string; details?: string; hint?: string }
      console.error('Error adding supplier company:', e?.message ?? err, {
        code: e?.code,
        details: e?.details,
        hint: e?.hint,
      })
      toast.error(t('supplierProfile.toastCompanyAddFail'))
    } finally {
      setCompanySaving(false)
    }
  }

  return (
    <Dialog
      open={addCompanyOpen}
      onOpenChange={(open) => {
        onAddCompanyOpenChange(open)
        if (!open) resetCompanyForm()
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('supplierProfile.dialogAddCompanyTitle')}</DialogTitle>
          <DialogDescription>{t('supplierProfile.dialogAddCompanyDescription')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleAddCompany}>
          <SupplierCompanyFields
            idPrefix="dialog"
            values={companyFields}
            onChange={(patch) => setCompanyFields((prev) => ({ ...prev, ...patch }))}
          />
          <DialogFooter className="mt-6 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                resetCompanyForm()
                onAddCompanyOpenChange(false)
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={companySaving || !companyFields.company_name.trim()}>
              {companySaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  {t('supplierProfile.adding')}
                </>
              ) : (
                t('supplierProfile.addCompany')
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
