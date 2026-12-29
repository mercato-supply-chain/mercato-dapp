'use client'

import { useState, type ReactNode } from 'react'
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useI18n } from '@/lib/i18n/provider'

type FieldProps = { value: string; onChange: (value: string) => void }

export function EmailField({ value, onChange, disabled }: FieldProps & { disabled?: boolean }) {
  const { t } = useI18n()
  return (
    <div className="space-y-2">
      <Label htmlFor="email">{t('auth.email')}</Label>
      <Input id="email" name="email" disabled={disabled} type="email" autoComplete="email" spellCheck={false} autoCapitalize="none"
        placeholder={t('auth.emailExample')} required value={value} onChange={(e) => onChange(e.target.value)}
        className="h-12 rounded-xl px-4" />
    </div>
  )
}

export function PasswordField({ value, onChange, label, current, confirm, children, error }: FieldProps & {
  label: string
  current?: boolean
  confirm?: boolean
  error?: string
  children?: ReactNode
}) {
  const { t } = useI18n()
  const [visible, setVisible] = useState(false)
  const id = confirm ? 'repeat-password' : 'password'
  const hint = !current && !confirm
  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <Label htmlFor={id}>{label}</Label>
        {children}
      </div>
      <div className="relative">
        <Input id={id} name={confirm ? 'repeatPassword' : 'password'} type={visible ? 'text' : 'password'}
          autoComplete={current ? 'current-password' : 'new-password'} autoCapitalize="none" spellCheck={false}
          aria-invalid={!!error} aria-describedby={error ? `${id}-error` : hint ? 'password-hint' : undefined} required value={value}
          onChange={(e) => onChange(e.target.value)} className="h-12 rounded-xl pl-4 pr-12 aria-invalid:border-red-600" />
        <button type="button" aria-controls={id}
          aria-label={t(visible ? 'auth.hidePassword' : 'auth.showPassword', { field: label })}
          onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-muted-foreground hover:text-primary focus-visible:outline-ring">
          {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
        </button>
      </div>
      {error && <p role="alert" id={`${id}-error`} className="text-sm text-red-800 dark:text-red-200">{error}</p>}
      {hint && !error && <p id="password-hint" className="text-sm text-muted-foreground">{t('auth.minPassword')}</p>}
    </div>
  )
}

export function useNewPassword() {
  const { t } = useI18n()
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [checked, setChecked] = useState(false)

  const mismatch = password !== repeatPassword
  const tooShort = password.length < 6
  function validate() {
    setChecked(true)
    if (mismatch || tooShort) {
      document.getElementById(mismatch ? 'repeat-password' : 'password')?.focus()
      return false
    }
    return true
  }

  return {
    password,
    validate,
    first: {
      value: password,
      onChange: setPassword,
      error: checked && !mismatch && tooShort ? t('auth.passwordTooShort') : undefined,
    },
    confirmation: {
      value: repeatPassword,
      onChange: setRepeatPassword,
      error: checked && mismatch ? t('auth.passwordMismatch') : undefined,
    },
  }
}

export function AuthError({ error }: { error: string | null }) {
  if (!error) return null
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-sm text-red-800 dark:text-red-200">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{error}
    </div>
  )
}

export function AuthSubmit({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <Button type="submit" disabled={busy} aria-busy={busy} className="h-12 w-full rounded-full text-base">
      {busy && <Loader2 className="animate-spin" aria-hidden />}{children}
    </Button>
  )
}
