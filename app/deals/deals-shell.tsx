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

      <main id="main" tabIndex={-1} className="market-wrap py-10 sm:py-14">
        <header className="mb-8">
          <h1 className="market-heading">{messages.nav.marketplace}</h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">
            {tr(messages, 'deals.description')}
          </p>
        </header>

        {children}
      </main>
    </div>
  )
}
