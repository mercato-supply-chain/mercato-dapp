'use client'

import { getLocalizedCategoryLabel } from '@/lib/categories'
import { useI18n } from '@/lib/i18n/provider'
import type { Supplier } from '@/lib/suppliers/directory-utils'
import { BusinessCard } from '@/components/directory/business-card'

export function SupplierDirectoryCard({ supplier, href }: { supplier: Supplier; href: string }) {
  const { messages: m } = useI18n()
  const categories = supplier.categories ?? []
  return (
    <BusinessCard
      row={supplier}
      expandBio={categories.length === 0}
      href={href}
      action={m.suppliersPage.viewSupplier}
      name={supplier.company_name || m.supplierDetail.fallbackSupplier}
    >
      {categories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {categories.slice(0, 3).map((category) => (
            <span
              key={category}
              className="rounded-full bg-mist px-2.5 py-1 text-xs font-medium text-primary dark:bg-primary/10"
            >
              {getLocalizedCategoryLabel(category, m)}
            </span>
          ))}
          {categories.length > 3 && (
            <span className="text-xs text-muted-foreground">+{categories.length - 3}</span>
          )}
        </div>
      )}
    </BusinessCard>
  )
}
