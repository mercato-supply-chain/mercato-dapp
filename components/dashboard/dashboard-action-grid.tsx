import Link from 'next/link'
import { ChevronRight, type LucideIcon } from 'lucide-react'

export type DashboardAction = {
  label: string
  description: string
  href: string
  icon: LucideIcon
  primary?: boolean
}

export function DashboardActionGrid({ title, actions }: { title: string; actions: DashboardAction[] }) {
  return (
    <section>
      <h2 className="workspace-heading mb-4">{title}</h2>
      <div className="grid gap-x-8 border-b md:grid-cols-2 md:border-0">
        {actions.map(({ href, label, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex min-w-0 items-center gap-4 border-t py-5 outline-offset-4"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mist text-evergreen transition-colors group-hover:bg-evergreen group-hover:text-white dark:bg-muted dark:text-emerald-200">
              <Icon size={20} aria-hidden />
            </span>
            <div className="flex-1">
              <p className="font-semibold tracking-tight">{label}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        ))}
      </div>
    </section>
  )
}
