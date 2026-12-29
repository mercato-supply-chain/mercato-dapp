'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function DealFactRow({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-start justify-between gap-x-4 gap-y-1 [overflow-wrap:anywhere] border-b border-border/50 py-3 last:border-0',
        className,
      )}
    >
      <span className="max-w-full text-sm text-muted-foreground">{label}</span>
      <div className="min-w-0 text-right text-sm font-medium">{children}</div>
    </div>
  )
}
