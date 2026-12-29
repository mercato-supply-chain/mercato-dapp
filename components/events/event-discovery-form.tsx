'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n/provider'
import type { Messages } from '@/lib/i18n/dictionaries'
import { leadRoleValues } from '@/lib/events/lead-schema'
import type { EventConfig } from '@/lib/events/config'
import { EventThankYou } from '@/components/events/event-thank-you'
import { roleFormCopyKey, type RoleFormFieldKey } from '@/lib/events/role-form-copy'
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react'

function formSchema(copy: Messages['events']['common']) {
  const limit = (max: number) => copy.tooLong.replace('{max}', String(max))
  const required = (max: number) => z.string().trim().min(1, copy.required).max(max, limit(max))
  return z.object({
    name: z.string().trim().min(2, copy.invalidName).max(120, limit(120)),
    email: z.string().trim().email(copy.invalidEmail).max(254, limit(254)),
    company: required(200),
    role: z.enum(leadRoleValues),
    country: required(100),
    phone: z.string().trim().max(40, limit(40)).optional(),
    current_financing: required(500),
    funding_timeline: required(200),
    supplier_payment_process: required(1000),
    biggest_challenge: required(2000),
    last_financing_experience: z.string().trim().max(2000, limit(2000)).optional(),
    consent: z.boolean().refine((value) => value === true, copy.consentRequired),
  })
}

type FormValues = z.infer<ReturnType<typeof formSchema>>
type TextField = Exclude<keyof FormValues, 'consent' | 'role'>

type EventDiscoveryFormProps = {
  event: EventConfig
}

const ROLE_LABEL_KEYS: Record<(typeof leadRoleValues)[number], string> = {
  pyme: 'events.common.rolePyme',
  investor: 'events.common.roleInvestor',
  supplier: 'events.common.roleSupplier',
  other: 'events.common.roleOther',
}

const STEP_FIELDS: (keyof FormValues)[][] = [
  ['name', 'email', 'role'],
  ['company', 'country', 'phone'],
  ['current_financing', 'funding_timeline'],
  ['supplier_payment_process', 'biggest_challenge', 'last_financing_experience'],
  ['consent'],
]

const TOTAL_STEPS = STEP_FIELDS.length

export function EventDiscoveryForm({ event }: EventDiscoveryFormProps) {
  const { t, locale, messages } = useI18n()
  const copy = messages.events.common
  const schema = useMemo(() => formSchema(copy), [copy])
  const panel = useRef<HTMLDivElement>(null)
  const previousStep = useRef(0)
  const searchParams = useSearchParams()
  const [step, setStep] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: '',
      email: '',
      company: '',
      role: 'pyme',
      country: event.defaultCountry ?? '',
      phone: '',
      current_financing: '',
      funding_timeline: '',
      supplier_payment_process: '',
      biggest_challenge: '',
      last_financing_experience: '',
      consent: false,
    }),
    [event.defaultCountry],
  )

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onTouched',
  })

  useEffect(() => {
    if (previousStep.current === step && !submitted) return
    previousStep.current = step
    panel.current?.focus({ preventScroll: true })
    panel.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [step, submitted])

  const role = useWatch({ control: form.control, name: 'role' })

  const rq = (field: RoleFormFieldKey) => t(roleFormCopyKey(role, field))

  const stepTitle =
    step === 0
      ? t('events.common.formStep1Title')
      : step === 1
        ? t('events.common.formStep2Title')
        : step === 2
          ? rq('formStep3Title')
          : step === 3
            ? rq('formStep4Title')
            : t('events.common.formStep5Title')

  const stepSubtitle =
    step === 0
      ? t('events.common.formStep1Subtitle')
      : step === 1
        ? rq('formStep2Subtitle')
        : step === 2
          ? rq('formStep3Subtitle')
          : step === 3
            ? rq('formStep4Subtitle')
            : t('events.common.formStep5Subtitle')

  const goNext = async () => {
    const fields = STEP_FIELDS[step]
    const valid = await form.trigger(fields, { shouldFocus: true })
    if (!valid) return
    setStep(Math.min(step + 1, TOTAL_STEPS - 1))
    setSubmitError(null)
  }

  const goBack = () => {
    setStep((current) => Math.max(current - 1, 0))
    setSubmitError(null)
  }

  const onSubmit = async (values: FormValues) => {
    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_slug: event.slug,
          ...values,
          consent: true,
          locale,
          utm_source: searchParams.get('utm_source') ?? undefined,
          utm_medium: searchParams.get('utm_medium') ?? undefined,
          utm_campaign: searchParams.get('utm_campaign') ?? undefined,
          referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
        }),
      })

      if (!response.ok) {
        throw new Error('submit_failed')
      }

      setSubmitted(true)
    } catch {
      setSubmitError(t('events.common.submitError'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const isLastStep = step === TOTAL_STEPS - 1

  const fields: Record<TextField, { label: string; placeholder: string; autoComplete?: string; rows?: number }> = {
    name: { label: copy.name, placeholder: copy.namePlaceholder, autoComplete: 'name' },
    email: { label: copy.email, placeholder: copy.emailPlaceholder, autoComplete: 'email' },
    company: { label: copy.company, placeholder: copy.companyPlaceholder, autoComplete: 'organization' },
    country: { label: copy.country, placeholder: copy.countryPlaceholder, autoComplete: 'country-name' },
    phone: { label: copy.phone, placeholder: copy.phonePlaceholder, autoComplete: 'tel' },
    current_financing: { label: rq('currentFinancing'), placeholder: rq('currentFinancingPlaceholder'), rows: 4 },
    funding_timeline: { label: rq('fundingTimeline'), placeholder: rq('fundingTimelinePlaceholder') },
    supplier_payment_process: { label: rq('supplierPaymentProcess'), placeholder: rq('supplierPaymentProcessPlaceholder'), rows: 3 },
    biggest_challenge: { label: rq('biggestChallenge'), placeholder: rq('biggestChallengePlaceholder'), rows: 3 },
    last_financing_experience: { label: rq('lastFinancingExperience'), placeholder: rq('lastFinancingExperiencePlaceholder'), rows: 3 },
  }
  const inputClass = 'h-12 scroll-mt-32 rounded-xl px-4 aria-invalid:border-red-600'
  const errorClass = 'text-red-800 dark:text-red-200'

  return (
    <section id="event-discovery-form" tabIndex={-1} className="scroll-mt-16 bg-mist py-12 outline-none dark:bg-muted/50 sm:py-16">
      <div className={cn('market-wrap', !submitted && 'grid items-start gap-8 lg:grid-cols-[1fr_1.35fr] lg:gap-20')}>
        {!submitted && (
          <div>
            <h2 className="market-heading">{copy.formTitle}</h2>
            <p className="mt-4 max-w-lg text-pretty leading-relaxed text-muted-foreground">{copy.formSubtitle}</p>
          </div>
        )}
        <div ref={panel} tabIndex={-1} role="group" aria-labelledby={submitted ? undefined : 'survey-step-title'}
          className={cn('min-w-0 scroll-mt-24 outline-none', !submitted && 'rounded-3xl bg-card p-5 sm:p-8')}>
          {submitted ? <EventThankYou /> : (
            <Form {...form}>
              <form noValidate onSubmit={isLastStep ? form.handleSubmit(onSubmit) : (e) => { e.preventDefault(); void goNext() }}>
                <div className="mb-5 flex items-center justify-between gap-4 text-sm font-medium text-primary">
                  <span>{t('events.common.stepOf', { current: step + 1, total: TOTAL_STEPS })}</span>
                  <span>{Math.round(((step + 1) / TOTAL_STEPS) * 100)}%</span>
                </div>
                <div className="mb-6 flex gap-1.5" aria-hidden>
                  {STEP_FIELDS.map(([key], index) => (
                    <span key={key} className={cn('h-1.5 flex-1 rounded-full', index <= step ? 'bg-primary' : 'bg-muted')} />
                  ))}
                </div>
                <h3 id="survey-step-title" className="workspace-heading" aria-live="polite">{stepTitle}</h3>
                <p className="mb-5 mt-2 text-pretty leading-relaxed text-muted-foreground">{stepSubtitle}</p>
                <div className="space-y-5">
                  {STEP_FIELDS[step].map((name) => {
                    if (name === 'role') return (
                      <FormField key={name} control={form.control} name={name} render={({ field }) => (
                        <FormItem>
                          <FormLabel>{copy.role}</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className={inputClass} ref={field.ref}><SelectValue /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {leadRoleValues.map((key) => <SelectItem key={key} value={key}>{t(ROLE_LABEL_KEYS[key])}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          <FormMessage className={errorClass} role="alert" />
                        </FormItem>
                      )} />
                    )
                    if (name === 'consent') return (
                      <FormField key={name} control={form.control} name={name} render={({ field }) => (
                        <FormItem>
                          <div className="mb-5 rounded-xl bg-mist p-4 text-sm [overflow-wrap:anywhere] dark:bg-muted">
                            <p className="font-semibold">{form.getValues('name')} · {form.getValues('company')}</p>
                            <p className="mt-1 text-muted-foreground">{form.getValues('email')}</p>
                            {form.getValues('phone') && <p className="mt-1 text-muted-foreground">{form.getValues('phone')}</p>}
                          </div>
                          <div className="flex items-start gap-3">
                            <FormControl>
                              <Checkbox ref={field.ref} checked={field.value} onCheckedChange={field.onChange}
                                className="mt-0.5 size-5 shrink-0 rounded-md" />
                            </FormControl>
                            <FormLabel className="cursor-pointer font-normal leading-relaxed text-foreground">{copy.consent}</FormLabel>
                          </div>
                          <FormMessage className={errorClass} role="alert" />
                        </FormItem>
                      )} />
                    )
                    const { label, placeholder, rows, autoComplete } = fields[name]
                    return (
                      <FormField key={name} control={form.control} name={name} render={({ field }) => (
                        <FormItem>
                          <FormLabel className="block leading-snug text-foreground">{label}</FormLabel>
                          <FormControl>
                            {rows ? (
                              <Textarea rows={rows} className="scroll-mt-32 resize-y rounded-xl px-4 py-3 text-base aria-invalid:border-red-600 md:text-sm"
                                placeholder={placeholder} {...field} />
                            ) : (
                              <Input className={inputClass} type={name === 'email' ? 'email' : name === 'phone' ? 'tel' : 'text'}
                                autoComplete={autoComplete} placeholder={placeholder} {...field} />
                            )}
                          </FormControl>
                          <FormMessage className={errorClass} role="alert" />
                        </FormItem>
                      )} />
                    )
                  })}
                </div>
                {submitError && <p className={cn('mt-5 text-sm', errorClass)} role="alert">{submitError}</p>}
                <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                  {step > 0 && (
                    <Button type="button" variant="ghost" className="h-12" onClick={goBack} disabled={isSubmitting}>
                      <ArrowLeft aria-hidden />{copy.stepBack}
                    </Button>
                  )}
                  <Button type="submit" className="h-auto min-h-12 whitespace-normal px-6 sm:ml-auto" disabled={isSubmitting}>
                    {isLastStep ? (
                      isSubmitting ? <><Loader2 className="animate-spin" aria-hidden />{copy.submitting}</> : copy.submit
                    ) : (
                      <>{copy.stepNext}<ArrowRight aria-hidden /></>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </div>
      </div>
    </section>
  )
}
