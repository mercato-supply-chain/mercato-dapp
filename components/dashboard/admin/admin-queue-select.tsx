'use client'

import { useRouter } from 'next/navigation'
import type { ComponentProps } from 'react'

type QueueSelectProps = ComponentProps<'select'> & { basePath: string } & (
    | { name: 'company'; sort: string; company?: never }
    | { name: 'sort'; company: string | null; sort?: never }
  )

export function AdminQueueSelect({ basePath, company, sort, ...props }: QueueSelectProps) {
  const router = useRouter()
  return (
    <select
      {...props}
      onChange={({ target }) => {
        const selected = target.name === 'company' ? target.value : company
        const params = new URLSearchParams({ sort: sort ?? target.value })
        if (selected) params.set('company', selected)
        router.push(basePath + '?' + params, { scroll: false })
      }}
    />
  )
}
