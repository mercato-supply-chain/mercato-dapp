'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { VerifiedBadge } from '@/components/verified-badge'
import { useI18n } from '@/lib/i18n/provider'
import { BusinessLocation, BusinessMark, type Business } from './business-identity'

export function BusinessCard({ row, name, href, children, action, expandBio }: {
  row: Business
  name: string
  href: string
  children: ReactNode
  action: string
  expandBio?: boolean
}) {
  const { messages: m } = useI18n()
  return (
    <article className="group relative flex min-w-0 flex-col rounded-2xl border bg-card p-5 transition-colors [overflow-wrap:anywhere] hover:border-primary/50 focus-within:border-primary sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <BusinessMark row={row} name={name} />
        <h2 className="min-w-0 text-lg font-semibold leading-tight tracking-tight text-pine dark:text-foreground">
          <Link href={href} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring">
            {name}
          </Link>
          {row.verified && <VerifiedBadge label={m.common.verified} tooltip={m.common.verifiedCompanyTooltip} className="relative ml-1.5 align-middle" />}
        </h2>
      </div>
      <BusinessLocation row={row} messages={m} />
      {row.bio && <p className={cn('mt-3 text-sm leading-relaxed text-muted-foreground', expandBio ? 'line-clamp-5' : 'line-clamp-2')}>{row.bio}</p>}
      <div className="mt-auto pt-5">{children}</div>
      <div className="mt-5 flex items-center justify-between border-t pt-4 text-sm font-medium text-primary" aria-hidden>
        {action}<ArrowRight size={17} className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
      </div>
    </article>
  )
}

export function BusinessMetrics({ items }: { items: [string, string | number][] }) {
  return (
    <dl className="flex flex-wrap justify-between gap-x-4 gap-y-3">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs leading-5 text-muted-foreground">{label}</dt>
          <dd className="mt-0.5 font-semibold tabular-nums tracking-tight">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
