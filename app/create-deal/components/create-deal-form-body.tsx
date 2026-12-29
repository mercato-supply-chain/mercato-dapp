'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { DealForm } from '@/hooks/use-create-deal-form'
import { useI18n } from '@/lib/i18n/provider'
import { SupplierPicker, OrderFields, TermFields } from './order-form'
import { DealSummaryCard } from './deal-summary-card'
import { HowItWorksCard } from './how-it-works-card'
import { OrderReview } from './order-review'
import type { CreateDealFormData, PayableSupplier } from '../types'

type DealFormProps = {
  form: DealForm
  suppliers: PayableSupplier[]
  isSubmitting: boolean
  handleSubmit: () => void
  supplierError?: boolean
} & (
  | { mode: 'create'; missingSupplier?: boolean; isConnected: boolean; handleConnect: () => void; loading: boolean }
  | { mode: 'edit'; dealId: string }
)

const sections = [
  ['supplierId'],
  ['productName', 'quantity', 'unitPrice', 'description'],
  ['fundingWindowDays', 'term'],
] as const satisfies ReadonlyArray<ReadonlyArray<keyof CreateDealFormData>>

const REVIEW = sections.length

export function CreateDealFormBody(props: DealFormProps) {
  const { form, suppliers, handleSubmit, isSubmitting } = props
  const { t } = useI18n()
  const editing = props.mode === 'edit'
  const firstInvalid = sections.findIndex((fields) => fields.some((field) => form.errors[field]))
  const limit = firstInvalid < 0 ? REVIEW : firstInvalid
  const [step, setStep] = useState<number>(editing ? limit : 0)
  const [furthest, setFurthest] = useState<number>(editing ? REVIEW : 0)
  const reviewed = furthest === REVIEW
  const completed = Math.min(furthest, limit)
  const [showErrors, setShowErrors] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const reviewing = step === REVIEW
  const next = reviewed && limit > step ? limit : step + 1
  const exitHref = editing ? `/deals/${props.dealId}` : '/dashboard'
  const needsWallet = !editing && !props.isConnected
  const steps = [
    [t('createDeal.supplier'), t('createDeal.supplierHeading'), t('createDeal.supplierHeadingHelp')],
    [t('createDeal.order'), t('createDeal.goodsHeading'), t('createDeal.goodsHeadingHelp')],
    [t('createDeal.terms'), t('createDeal.termsHeading'), t('createDeal.termsHeadingHelp')],
    [t('createDeal.review'), t('createDeal.reviewHeading'), t(editing ? 'editDeal.description' : 'createDeal.reviewHint')],
  ]

  function goTo(target: number) {
    if (isSubmitting || target === step) return
    if (target > limit) {
      setShowErrors(true)
      requestAnimationFrame(() => document.querySelector<HTMLElement>('#order-fields [aria-invalid=true]')?.focus())
      return
    }
    setShowErrors(false)
    setFurthest(Math.max(furthest, target))
    setStep(target)
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      heading.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    })
  }

  const submitText = isSubmitting
    ? t(editing ? 'editDeal.saving' : 'createDeal.creating')
    : t(editing ? 'editDeal.save' : 'createDeal.create')

  return (
    <>
      <Link
        href={exitHref}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeft size={16} aria-hidden />
        {t(editing ? 'editDeal.backToDeal' : 'nav.dashboard')}
      </Link>
      <header className="mb-6 mt-3 flex flex-col justify-between gap-5 border-b pb-5 sm:mt-4 sm:gap-6 sm:pb-7 lg:mb-10 lg:flex-row lg:items-center">
        <h1 className="market-heading">{t(editing ? 'editDeal.title' : 'createDeal.title')}</h1>
        <ol aria-label={t('createDeal.steps')} className="grid w-full grid-cols-4 sm:flex sm:justify-between lg:w-[55%]">
          {steps.map(([label], index) => (
            <li className={cn('relative flex items-center max-sm:justify-center', index < REVIEW && 'sm:flex-1')} key={index}>
              <button
                type="button"
                disabled={index > limit || index > furthest + 1 || isSubmitting}
                onClick={() => goTo(index)}
                aria-current={step === index ? 'step' : undefined}
                className={cn(
                  'group flex flex-col items-center gap-1.5 rounded-md text-xs font-medium focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:gap-2 sm:text-sm',
                  index === step ? 'font-semibold text-primary' : 'text-muted-foreground enabled:hover:text-primary',
                )}
              >
                <span className={cn(
                  'grid size-8 place-items-center rounded-full border text-sm tabular-nums transition-colors',
                  index === step ? 'border-primary bg-primary text-primary-foreground'
                    : index < completed ? 'border-primary/10 bg-primary/10 text-primary' : 'border-border',
                )}>
                  {index < completed && index !== step ? <Check size={16} aria-hidden /> : index + 1}
                </span>
                {label}
              </button>
              {index < REVIEW && <span className={cn('h-px flex-1 max-sm:absolute max-sm:left-[calc(50%+1.35rem)] max-sm:top-4 max-sm:w-[calc(100%-2.7rem)] sm:mx-3', index < completed ? 'bg-primary/40' : 'bg-border')} />}
            </li>
          ))}
        </ol>
      </header>

      <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(21rem,35%)] xl:gap-x-16">
        <section className="min-w-0" aria-labelledby="order-heading">
          <h2 id="order-heading" ref={heading} tabIndex={-1} className="workspace-heading scroll-mt-24 outline-none">
            <span className="sr-only">{t('createDeal.stepProgress', { current: step + 1, total: steps.length })}. </span>
            {steps[step][1]}
          </h2>
          <p className="mb-5 mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">
            {steps[step][2]}
          </p>
          <form
            id="order-fields"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              if (!reviewing) goTo(next)
            }}
          >
            {step === 0 && !editing && props.missingSupplier && !form.selectedSupplier && (
              <p role="status" className="mb-4 rounded-xl bg-muted p-4 text-sm">{t('directory.missingSupplier')}</p>
            )}
            {step === 0 && (
              <SupplierPicker
                key={!editing && props.loading ? 'loading' : 'ready'}
                suppliers={suppliers}
                form={form}
                loading={!editing && props.loading}
                loadError={props.supplierError}
                showErrors={showErrors}
              />
            )}
            {step === 1 && <OrderFields form={form} showErrors={showErrors} />}
            {step === 2 && <TermFields form={form} showErrors={showErrors} />}
            {reviewing && <OrderReview form={form} onChange={goTo} disabled={isSubmitting} />}
          </form>
        </section>

        <aside className={cn(
          'min-w-0 space-y-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1',
          step === 0 && 'max-lg:row-start-3',
        )}>
          {step === 0 && !editing
            ? <HowItWorksCard />
            : <DealSummaryCard form={form} compact={!reviewing} />}
        </aside>

        <div className="min-w-0 self-start border-t pt-5 lg:col-start-1">
          {reviewing && !editing && (
            <p className="mb-4 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
              <Wallet className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {t(needsWallet ? 'createDeal.walletHint' : 'createDeal.connectedHint')}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {step > 0 ? (
              <Button type="button" variant="ghost" className="-ml-3" disabled={isSubmitting} onClick={() => goTo(step - 1)}>
                <ArrowLeft aria-hidden /> {t('common.back')}
              </Button>
            ) : (
              <Link className="text-sm font-medium text-muted-foreground hover:text-primary" href={exitHref}>
                {t('common.cancel')}
              </Link>
            )}
            {reviewing ? (
              <Button
                type="button"
                size="lg"
                className="ml-auto h-auto min-h-12 whitespace-normal px-5"
                disabled={!form.canSubmit || isSubmitting}
                onClick={needsWallet ? props.handleConnect : handleSubmit}
              >
                {isSubmitting && <LoaderCircle className="animate-spin" aria-hidden />}
                {needsWallet ? t('dealDetail.connectWalletSign') : submitText}
              </Button>
            ) : (
              <Button key="advance" type="submit" form="order-fields" size="lg" className="ml-auto h-12 px-5" disabled={step === 0 && !suppliers.length}>
                {next === REVIEW ? t('createDeal.reviewHeading') : t('common.continue')}
                <ArrowRight aria-hidden />
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
