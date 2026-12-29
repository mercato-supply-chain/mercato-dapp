'use client'

import Link from 'next/link'
import { useI18n } from '@/lib/i18n/provider'
import type { Supplier } from '@/lib/suppliers/directory-utils'
import { DirectoryBrowser } from '@/components/directory/directory-browser'
import { SupplierDirectoryCard } from '@/components/suppliers/supplier-directory-card'

export default function SuppliersDirectory({ initialSuppliers }: { initialSuppliers: Supplier[] }) {
  const { messages: m } = useI18n()
  return (
    <>
      <DirectoryBrowser
        kind="suppliers"
        rows={initialSuppliers}
        sorts={[
          {
            key: 'categories',
            label: m.directory.mostCategories,
            value: (row) => row.categories?.length ?? 0,
          },
        ]}
      >
        {(supplier, href) => <SupplierDirectoryCard key={supplier.id} supplier={supplier} href={href} />}
      </DirectoryBrowser>
      {initialSuppliers.length > 0 && (
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-mist p-6 dark:bg-muted sm:p-8">
          <h2 className="workspace-heading">{m.suppliersPage.bottomCtaPrefix}</h2>
          <Link href="/create-deal" className="market-action">
            {m.suppliersPage.bottomCtaLink}
          </Link>
        </div>
      )}
    </>
  )
}
