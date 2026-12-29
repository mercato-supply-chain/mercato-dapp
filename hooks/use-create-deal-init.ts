'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { payableSupplierAddress } from '@/lib/deals/order-fields'
import type { PayableSupplier } from '@/app/create-deal/types'

type CompanyRow = {
  id: string
  company_name: string | null
  bio: string | null
  address: string | null
  logo_url: string | null
  sector: string | null
  country: string | null
  verified: boolean | null
}

export function useCreateDealInit(options?: { redirectIfUnauthenticated?: boolean }) {
  const redirectIfUnauthenticated = options?.redirectIfUnauthenticated !== false
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const [userId, setUserId] = useState<string | null>(null)
  const [suppliers, setSuppliers] = useState<PayableSupplier[]>([])
  const [supplierError, setSupplierError] = useState(false)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (cancelled) return
      if (!user) {
        if (redirectIfUnauthenticated) {
          router.push('/auth/login')
        }
        setIsReady(true)
        return
      }
      setUserId(user.id)

      const { data, error } = await supabase
        .from('supplier_companies')
        .select('id, company_name, bio, address, logo_url, sector, country, verified')
        .order('company_name')

      if (cancelled) return
      if (error) {
        console.error('[useCreateDealInit] suppliers', error)
        setSupplierError(true)
        setSuppliers([])
        setIsReady(true)
        return
      }

      const payable = ((data ?? []) as CompanyRow[]).flatMap((row) => {
        const address = payableSupplierAddress(row.address)
        if (!address) return []
        return [
          {
            id: row.id,
            company_name: row.company_name?.trim() || 'Supplier',
            bio: row.bio?.trim() || null,
            address,
            logo_url: row.logo_url,
            sector: row.sector,
            country: row.country,
            verified: Boolean(row.verified),
          },
        ]
      })
      setSuppliers(payable)
      setIsReady(true)
    }

    void init().catch((error) => {
      if (cancelled) return
      console.error('[useCreateDealInit] initialization', error)
      setSupplierError(true)
      setIsReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [redirectIfUnauthenticated, router, supabase])

  return { userId, suppliers, isReady, supplierError }
}
