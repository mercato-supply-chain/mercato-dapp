'use client'

import Link from 'next/link'
import { useI18n } from '@/lib/i18n/provider'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'

const FAQ_IDS = [
  'whatIsMercato',
  'whoCanUse',
  'howFunded',
  'milestones',
  'investorRisk',
  'supplierPayment',
  'stellar',
  'getStarted',
] as const

export function LandingFaq() {
  const { t } = useI18n()

  const items = FAQ_IDS.map((id) => ({
    id,
    question: t(`landing.faq.items.${id}.q`),
    answer: t(`landing.faq.items.${id}.a`),
  }))

  return (
    <section
      id="faq"
      className="landing-section-anchor border-t bg-mist py-14 dark:bg-muted/40 md:py-20"
      aria-labelledby="landing-faq-heading"
    >
      <div className="market-wrap grid gap-8 lg:grid-cols-[2fr_3fr] lg:gap-20">
        <div>
          <h2 id="landing-faq-heading" className="market-heading">
            {t('landing.faq.titlePrefix')} {t('landing.faq.titleAccent')}
          </h2>
          <p className="mt-5 max-w-sm leading-relaxed text-muted-foreground">{t('landing.faq.description')}</p>
          <Button asChild className="mt-6 h-11 rounded-full bg-evergreen px-6 text-white hover:bg-pine">
            <Link href="/auth/sign-up">{t('landing.faq.signUpCta')}</Link>
          </Button>
        </div>
        <Accordion type="single" collapsible className="border-t" defaultValue="whatIsMercato">
          {items.map((item) => (
            <AccordionItem key={item.id} value={item.id}>
              <AccordionTrigger className="gap-4 py-5 text-left text-base font-semibold hover:no-underline">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
