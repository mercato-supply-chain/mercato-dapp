'use client'

import { useState } from 'react'
import { ReceiptText } from 'lucide-react'
import { repaymentBreakdown, PLATFORM_FEE_PERCENT, TW_PROTOCOL_FEE_PERCENT } from '@/lib/deals/fees'
import { formatAmount, intlLocales } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import { sampleHeroDeal } from '@/lib/landing/hero-deal'
import { LANDING_SECTION_IDS } from '@/lib/navigation/landing-nav'
import { calculateYieldAmount, calculateYieldAPR } from '@/lib/yield'

const sample = sampleHeroDeal()

export function LandingEstimate() {
  const { locale, t } = useI18n()
  const [amount, setAmount] = useState(String(sample.invoiceAmount))
  const [term, setTerm] = useState(sample.termDays)
  const principal = Number(amount)
  const valid = Number.isFinite(principal) && principal >= 0.01 && principal <= Number.MAX_SAFE_INTEGER / 100 && Number(principal.toFixed(2)) === principal
  const rate = calculateYieldAPR(term, principal)
  const breakdown = repaymentBreakdown(principal, calculateYieldAmount(principal, term, rate))
  const percent = (value: number) => value.toLocaleString(intlLocales[locale]) + '%'
  const money = (value: number) => valid ? formatAmount(locale, value) : '—'

  return (
    <section id={LANDING_SECTION_IDS.whyMercato} className="landing-section-anchor bg-pine text-white" aria-labelledby="estimate-heading">
      <div className="market-wrap grid items-center gap-10 py-14 lg:grid-cols-2 lg:gap-24 lg:py-20">
        <div>
          <h2 id="estimate-heading" className="market-heading text-white">{t('landing.estimate.title')}</h2>
          <p className="mt-4 max-w-[48ch] leading-relaxed text-white/80">{t('landing.estimate.description')}</p>
          <label className="mt-7 block text-sm font-medium" htmlFor="invoice">{t('landing.hero.deal.invoice')} (USDC)</label>
          <input
            id="invoice"
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            aria-invalid={!valid}
            aria-describedby={!valid ? 'invoice-error' : undefined}
            className="mt-2 w-full rounded-xl border border-white/40 bg-transparent px-4 py-3 text-xl tabular-nums outline-offset-4"
          />
          {!valid && <p id="invoice-error" className="mt-2 text-sm">{t('landing.estimate.invalid')}</p>}
          <fieldset className="mt-5">
            <legend className="mb-2 text-sm font-medium">{t('common.term')}</legend>
            <div className="grid grid-cols-3 gap-2">
              {[30, 60, 90].map((days) => (
                <label key={days}>
                  <input type="radio" className="peer sr-only" name="term" checked={days === term} onChange={() => setTerm(days)} />
                  <span className="block cursor-pointer rounded-xl border border-white/40 px-1 py-3 text-center text-sm font-medium peer-checked:bg-mist peer-checked:text-pine peer-focus-visible:outline peer-focus-visible:outline-offset-4">
                    {days} {t('common.days')}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="rounded-2xl bg-white p-6 text-pine sm:p-9" aria-live="polite" aria-atomic="true">
          <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <ReceiptText size={22} aria-hidden />{t('landing.hero.deal.investorReceives')}
          </h3>
          <dl className="mt-6 space-y-4 tabular-nums">
            {[
              [t('landing.hero.deal.invoice'), money(principal)],
              [t('landing.estimate.interest', { rate: rate.toLocaleString(intlLocales[locale]) }), money(breakdown.interest)],
              [t('landing.estimate.fees'), money(breakdown.total - breakdown.investorPayout)],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-x-4 text-sm sm:text-base">
                <dt className="text-[#51655e]">{label}</dt>
                <dd className="break-all font-medium">{value}</dd>
              </div>
            ))}
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-dashed border-[#b3c6be] pt-5 font-semibold">
              <dt>{t('landing.estimate.total')}</dt>
              <dd className="break-all text-2xl tracking-tight">{money(breakdown.total)} <span className="text-sm">USDC</span></dd>
            </div>
          </dl>
          <p className="mt-5 text-sm leading-relaxed text-[#51655e]">
            {t('landing.estimate.feeNote', { platform: percent(PLATFORM_FEE_PERCENT), protocol: percent(TW_PROTOCOL_FEE_PERCENT) })}
          </p>
        </div>
      </div>
    </section>
  )
}
