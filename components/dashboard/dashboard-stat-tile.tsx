import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

type DashboardStatTileProps = {
  label: string
  value: number | string
  icon: LucideIcon
  iconClassName?: string
  highlight?: boolean
  footer?: string
  inline?: boolean
  compact?: boolean
}

export function DashboardStatTile({
  label,
  value,
  icon: Icon,
  iconClassName,
  highlight,
  footer,
  inline,
  compact,
}: DashboardStatTileProps) {
  return (
    <div className={cn('flex min-w-0 flex-col [overflow-wrap:anywhere]',
      compact && 'max-sm:flex-row max-sm:flex-wrap max-sm:items-center max-sm:justify-between',
      !inline && 'rounded-2xl bg-mist p-4 dark:bg-muted sm:p-5',
    )}>
      <div className={cn("mb-2 flex items-start justify-between gap-1 text-sm font-medium text-muted-foreground", compact && "max-sm:mb-0")}>
        <p>{label}</p>
        <Icon className={cn('mt-0.5 hidden size-4 shrink-0 text-primary md:block', iconClassName)} aria-hidden />
      </div>
      <p className={cn('text-2xl font-semibold tabular-nums leading-tight tracking-tight text-pine dark:text-white sm:text-3xl',
        highlight && 'text-amber-800 dark:text-amber-300',
      )}>
        {value}
      </p>
      {footer && <p className="mt-1.5 w-full text-xs text-muted-foreground">{footer}</p>}
    </div>
  )
}
