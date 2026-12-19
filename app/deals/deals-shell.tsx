import type { ReactNode } from 'react'
import { Navigation } from '@/components/navigation'
import type { Messages } from '@/lib/i18n/dictionaries'
import { tr } from '@/lib/i18n/server'

/** Static marketplace chrome (navigation + page header). It needs no deal data,
 *  so it paints before either the cards or the summary have resolved. */
export function DealsShell({
  messages,
  children,
}: {
  messages: Messages
  children: ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navigation />

      <main id="main" tabIndex={-1} className="container mx-auto px-4 py-10">
        <header className="mb-8">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {tr(messages, 'deals.eyebrow')}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {tr(messages, 'deals.title')}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">
            {tr(messages, 'deals.description')}
          </p>
        </header>

        {children}
      </main>
    </div>
  )
}
