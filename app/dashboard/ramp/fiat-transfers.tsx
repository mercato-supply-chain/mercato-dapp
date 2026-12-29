'use client'

import Link from 'next/link'
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Clock3, ContactRound, Wallet } from 'lucide-react'
import { DashboardPageHeader } from '@/components/dashboard/dashboard-page-header'
import { choiceStyle, NetworkLabel, switchStyle, TransferRoute } from '@/components/dashboard/treasury-ui'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useMercatoWallet } from '@/hooks/use-mercato-wallet'
import { intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import { getStellarNetwork } from '@/lib/mercato-wallet'

export function FiatTransfers({ cashOut }: { cashOut: boolean }) {
  const { messages: { treasury: m }, locale } = useI18n()
  const { publicKey, balances } = useMercatoWallet()
  return (
    <div className="workspace-page max-w-5xl">
      <DashboardPageHeader title={m.transfers} description={m.transferBody} />
      <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
        <Tabs key={String(cashOut)} defaultValue={cashOut ? 'out' : 'in'} className="min-w-0 rounded-2xl border bg-card p-4 sm:p-6">
          <TabsList className={switchStyle} aria-label={m.transfers}>
            <TabsTrigger value="in" className={choiceStyle}><ArrowDownLeft className="mr-1 hidden size-4 min-[375px]:block" />{m.add}</TabsTrigger>
            <TabsTrigger value="out" className={choiceStyle}><ArrowUpRight className="mr-1 hidden size-4 min-[375px]:block" />{m.cash}</TabsTrigger>
          </TabsList>
          {['in', 'out'].map(direction => (
            <TabsContent key={direction} value={direction} className="mt-6 space-y-6">
              <TransferRoute toWallet={direction === 'in'} wallet={publicKey} />
              <div className="flex items-start gap-3 text-sm leading-relaxed">
                <Clock3 className="mt-1 size-4 shrink-0 text-amber-700 dark:text-amber-300" />
                <div>
                  <h2 className="font-semibold">{m.unavailable}</h2>
                  <p className="mt-1 text-muted-foreground">{direction === 'in' ? m.noIn : m.noOut}</p>
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
        <div className="min-w-0 space-y-6">
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-semibold"><Wallet className="size-4 text-primary" />{m.wallet}</h2>
              <NetworkLabel network={getStellarNetwork()} />
            </div>
            <p className="my-4 break-words text-xl font-semibold tracking-tight tabular-nums">
              {publicKey ? `${balances?.usdc == null ? '—' : Number(balances.usdc).toLocaleString(intlLocales[locale], { maximumFractionDigits: 7 })} USDC` : m.disconnected}
            </p>
            <Button asChild variant="outline"><Link href="/dashboard/wallets">{m.manage}<ArrowRight className="size-4" /></Link></Button>
          </section>
          <section className="px-1">
            <h2 className="flex items-center gap-2 font-semibold"><ContactRound className="size-4 text-primary" />{m.setup}</h2>
            <p className="my-3 text-sm leading-relaxed text-muted-foreground">{m.setupBody}</p>
            <Link href="/dashboard/ramp/blindpay-setup" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
              {m.details}<ArrowRight className="size-4" />
            </Link>
          </section>
        </div>
      </div>
    </div>
  )
}
