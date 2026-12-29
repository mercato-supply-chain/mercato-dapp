'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, ChevronRight } from 'lucide-react'
import type { AdminTask, AdminTaskPriority } from '@/lib/admin/types'
import type { Messages } from '@/lib/i18n/dictionaries'
import { useI18n } from '@/lib/i18n/provider'

const priorityStyles: Record<AdminTaskPriority, string> = {
  critical: 'bg-destructive/10 text-red-800 dark:text-red-200',
  high: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200',
  normal: 'bg-mist text-primary dark:bg-primary/10',
  informational: 'bg-muted text-muted-foreground',
}

export function formatTaskAge(ageMs: number | null, messages: Messages): string | null {
  if (ageMs == null) return null
  const minutes = Math.max(1, Math.floor(ageMs / 60_000))
  const hours = Math.floor(minutes / 60)
  const m = messages.adminOverview
  if (minutes < 60) return m.ageMinutes.replace('{count}', String(minutes))
  if (hours < 48) return m.ageHours.replace('{count}', String(hours))
  return m.ageDays.replace('{count}', String(Math.floor(hours / 24)))
}

export function AdminTaskInbox({ tasks, children }: { tasks: AdminTask[]; children?: React.ReactNode }) {
  const { t, messages } = useI18n()
  const [priority, setPriority] = useState('')
  const m = messages.adminOverview
  const priorities = [...new Set(tasks.map((task) => task.priority))]
  const active = priorities.some((p) => p === priority) ? priority : ''
  const visible = active ? tasks.filter((task) => task.priority === active) : tasks
  return (
    <section id="tasks" className="min-w-0 scroll-mt-24">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 className="workspace-heading">{m.inboxTitle}</h2>
        {priorities.length > 1 && (
          <select
            aria-label={messages.adminTools.priority}
            className="h-10 rounded-full border bg-card px-3 text-sm font-medium"
            value={active}
            onChange={(event) => setPriority(event.target.value)}
          >
            <option value="">
              {messages.adminTools.allPriorities} ({tasks.length})
            </option>
            {priorities.map((key) => (
              <option key={key} value={key}>
                {m.priority[key]} ({tasks.filter((task) => task.priority === key).length})
              </option>
            ))}
          </select>
        )}
      </div>
      <p className="mb-5 text-sm text-muted-foreground">{m.inboxDescription}</p>
      {children}
      {tasks.length === 0 ? (
        <div className="rounded-2xl bg-mist p-8 text-center dark:bg-muted">
          <CheckCircle2 className="mx-auto mb-3 size-7 text-primary" />
          <p className="font-semibold">{m.inboxEmptyTitle}</p>
          <p className="mt-1 text-sm text-muted-foreground">{m.inboxEmptyHint}</p>
        </div>
      ) : (
        <ul className="divide-y border-y">
          {visible.map((task) => {
            const age = formatTaskAge(task.ageMs, messages)
            return (
              <li key={task.id}>
                <Link
                  href={task.href}
                  className="group grid items-center gap-2 rounded-lg py-4 hover:bg-mist/70 focus-visible:ring-2 dark:hover:bg-muted sm:grid-cols-[6rem_minmax(0,1fr)_auto]"
                >
                  <span
                    className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ${priorityStyles[task.priority]}`}
                  >
                    {m.priority[task.priority]}
                  </span>
                  <div className="min-w-0 text-sm [overflow-wrap:anywhere]">
                    <p className="font-semibold">{t(task.titleKey, task.titleParams)}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {[task.entityLabel, t(task.stateKey), age].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-primary group-hover:underline">
                    {t(task.actionKey)} <ChevronRight className="size-4" />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
