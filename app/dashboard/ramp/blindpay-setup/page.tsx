'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DashboardPageHeader } from '@/components/dashboard/dashboard-page-header'
import { useI18n } from '@/lib/i18n/provider'

export default function BlindPaySetupPage() {
  const { messages: { treasury: m } } = useI18n()
  const [state, setState] = useState<'idle' | 'loading' | 'error' | 'saved' | 'existing'>('idle')
  const loading = state === 'loading'

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    const body = Object.fromEntries(new FormData(event.currentTarget))
    setState('loading')
    try {
      const [config, customer] = await Promise.all([
        fetch('/api/ramp/config'),
        fetch('/api/ramp/customer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
      ])
      const result = await customer.json()
      if (!config.ok || !customer.ok || !result.ok || !result.customer?.id) {
        setState('error')
        return
      }
      setState(result.existing ? 'existing' : 'saved')
    } catch {
      setState('error')
    }
  }

  return (
    <div className="workspace-page max-w-3xl">
      <Link href="/dashboard/ramp" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
        <ArrowLeft className="size-4" />{m.back}
      </Link>
      <DashboardPageHeader title={m.setup} description={m.setupBody} />
      {state === 'saved' || state === 'existing' ? (
        <section role="status" className="space-y-4 rounded-2xl bg-mist p-6 dark:bg-muted">
          <CheckCircle2 className="size-7 text-primary" />
          <h2 className="workspace-heading">{m[state]}</h2>
          <p className="leading-relaxed text-muted-foreground">{m.savedBody}</p>
          <Button asChild><Link href="/dashboard/wallets">{m.manage}</Link></Button>
        </section>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border bg-card p-5 sm:p-8">
          <h2 className="workspace-heading">{m.details}</h2>
          {(['email', 'name', 'company'] as const).map(key => (
            <label key={key} className="block text-sm font-medium">
              {m[key]}
              <Input name={key} id={key} type={key === 'email' ? 'email' : 'text'} disabled={loading}
                autoComplete={key === 'company' ? 'organization' : key} required={key === 'email'} className="mt-2 h-12 rounded-xl" />
            </label>
          ))}
          {state === 'error' && <p role="alert" className="text-sm text-destructive">{m.setupError}</p>}
          <Button type="submit" className="h-12 w-full" disabled={loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}{loading ? m.saving : m.save}
          </Button>
        </form>
      )}
      <p className="mt-5 flex items-start gap-2 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" />{m.safety}</p>
    </div>
  )
}
