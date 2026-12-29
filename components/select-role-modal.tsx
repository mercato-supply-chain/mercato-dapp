'use client'

import { useState } from 'react'
import { Package, TrendingUp, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { createClient } from '@/lib/supabase/client'
import { useI18n } from '@/lib/i18n/provider'
import { toast } from 'sonner'

type UserType = 'pyme' | 'investor' | 'supplier'

interface SelectRoleModalProps {
  userId: string
  onComplete: (userType: UserType) => void
}

export function SelectRoleModal({ userId, onComplete }: SelectRoleModalProps) {
  const { t } = useI18n()
  const [selected, setSelected] = useState<UserType>('pyme')
  const [isSaving, setIsSaving] = useState(false)

  const handleContinue = async () => {
    setIsSaving(true)
    const supabase = createClient()

    const { error } = await supabase.from('profiles').update({ user_type: selected }).eq('id', userId)

    setIsSaving(false)

    if (error) {
      toast.error(t('auth.genericError'))
      return
    }

    onComplete(selected)
  }

  const roles: { value: UserType; label: string; hint: string; Icon: typeof Package }[] = [
    { value: 'pyme', label: t('auth.rolePyme'), hint: t('auth.rolePymeHint'), Icon: Package },
    {
      value: 'investor',
      label: t('auth.roleInvestor'),
      hint: t('auth.roleInvestorHint'),
      Icon: TrendingUp,
    },
    { value: 'supplier', label: t('auth.roleSupplier'), hint: t('auth.roleSupplierHint'), Icon: Users },
  ]

  return (
    <Dialog open>
      <DialogContent
        showClose={false}
        className="sm:max-w-md"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="pr-0">{t('auth.selectRoleTitle')}</DialogTitle>
          <DialogDescription>{t('auth.selectRoleDescription')}</DialogDescription>
        </DialogHeader>

        <fieldset
          aria-label={t('auth.selectRoleTitle')}
          disabled={isSaving}
          className="grid min-w-0 gap-3 py-1"
        >
          {roles.map(({ value, label, hint, Icon }) => (
            <label
              key={value}
              htmlFor={`role-modal-${value}`}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 ${
                selected === value
                  ? 'border-primary bg-mist text-primary dark:bg-primary/10'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <Icon className="size-5 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{label}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span>
              </span>
              <input
                type="radio"
                name="mercato-role"
                value={value}
                id={`role-modal-${value}`}
                checked={selected === value}
                onChange={() => setSelected(value)}
                className="size-4 shrink-0 cursor-pointer accent-primary focus:outline-none"
              />
            </label>
          ))}
        </fieldset>

        <Button className="mt-2 h-11 w-full font-medium" onClick={handleContinue} disabled={isSaving}>
          {isSaving ? t('auth.selectRoleSaving') : t('auth.selectRoleContinue')}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
