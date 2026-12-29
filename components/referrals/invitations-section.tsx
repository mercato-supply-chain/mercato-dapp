'use client'

import { useRouter } from 'next/navigation'
import { formatLocalizedDate } from '@/lib/i18n/format'
import { useI18n } from '@/lib/i18n/provider'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { useState } from 'react'
import { Copy, Check, Loader2, Plus, RefreshCw, Ban } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { ReferralInvitationView } from '@/lib/referrals/get-supplier-referral-dashboard'
import { toast } from 'sonner'

type Company = { id: string; company_name: string | null }

type Labels = {
  previous: string
  next: string
  title: string
  empty: string
  company: string
  label: string
  recipient: string
  status: string
  opens: string
  created: string
  create: string
  createTitle: string
  ready: string
  createError: string
  revokeError: string
  copyError: string
  regenerateError: string
  createDescription: string
  labelPlaceholder: string
  emailPlaceholder: string
  copyLink: string
  copied: string
  revoke: string
  regenerate: string
  confirmRevoke: string
  directReferral: string
  statusLabels: Record<string, string>
}

type Props = {
  invitations: ReferralInvitationView[]
  companies: Company[]
  labels: Labels
  page: number
  total: number
  pageSize: number
  baseQuery: string
}

export function ReferralInvitationsSection({
  invitations,
  companies,
  labels,
  page,
  total,
  pageSize,
  baseQuery,
}: Props) {
  const { messages, locale } = useI18n()
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? '')
  const [label, setLabel] = useState('')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  const copyUrl = async (url: string) => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function changeDialog(open: boolean) {
    setDialogOpen(open)
    if (!open && inviteUrl) {
      setInviteUrl(null)
      setCopied(false)
      setLabel('')
      setRecipientEmail('')
    }
  }

  const handleCreate = async () => {
    if (!companyId || creating || inviteUrl) return
    setCreating(true)
    try {
      const res = await fetch('/api/referral/invitations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplierCompanyId: companyId,
          label: label.trim() || undefined,
          recipientEmail: recipientEmail.trim() || undefined,
        }),
      })
      const raw = await res.text()
      let data: { error?: string; inviteUrl?: string; id?: string } = {}
      if (raw.trim()) {
        try {
          const parsed: unknown = JSON.parse(raw)
          if (!parsed || typeof parsed !== 'object') {
            throw new Error('invalid')
          }
          data = parsed as typeof data
        } catch {
          throw new Error(labels.createError)
        }
      }
      if (!res.ok) {
        throw new Error(
          typeof data.error === 'string' && data.error.length > 0 && data.error.length < 120
            ? data.error
            : labels.createError,
        )
      }
      if (typeof data.inviteUrl !== 'string' || !data.inviteUrl) {
        throw new Error(labels.createError)
      }
      setInviteUrl(data.inviteUrl)
      // The one-time link is only in this response. Keep it visible through the list refresh.
      setDialogOpen(true)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : labels.createError)
    } finally {
      setCreating(false)
    }
  }

  const handleRevoke = async (id: string) => {
    setLoadingId(id)
    try {
      const res = await fetch(`/api/referral/invitations/${id}/revoke`, { method: 'POST' })
      if (!res.ok) throw new Error('Failed')
      router.refresh()
    } catch {
      toast.error(labels.revokeError)
    } finally {
      setLoadingId(null)
    }
  }

  const handleRegenerate = async (id: string) => {
    setLoadingId(id)
    try {
      const res = await fetch(`/api/referral/invitations/${id}/regenerate`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? labels.regenerateError)
      if (!data.inviteUrl) throw new Error(labels.regenerateError)
      try {
        await copyUrl(data.inviteUrl)
        toast.success(labels.copied)
      } catch {
        setInviteUrl(data.inviteUrl)
        setDialogOpen(true)
        toast.error(labels.copyError)
      }
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : labels.regenerateError)
    } finally {
      setLoadingId(null)
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="workspace-heading">{labels.title}</h2>
        <Dialog open={dialogOpen} onOpenChange={changeDialog}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2">
              <Plus className="h-4 w-4" aria-hidden />
              {labels.create}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{inviteUrl ? labels.ready : labels.createTitle}</DialogTitle>
              <DialogDescription>{labels.createDescription}</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <fieldset
                disabled={creating || !!inviteUrl}
                className="min-w-0 space-y-3"
                hidden={!!inviteUrl}
              >
                <div className="space-y-2">
                  <Label htmlFor="invitation-company">{labels.company}</Label>
                  <select
                    id="invitation-company"
                    value={companyId}
                    onChange={(e) => setCompanyId(e.target.value)}
                    className="flex h-11 w-full appearance-none rounded-xl border border-input bg-background bg-[length:1rem] bg-[right_0.75rem_center] bg-no-repeat px-3 pr-10 text-sm"
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
                    }}
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.company_name ?? c.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invitation-label">{labels.label}</Label>
                  <Input
                    id="invitation-label"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder={labels.labelPlaceholder}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invitation-recipient">{labels.recipient}</Label>
                  <Input
                    id="invitation-recipient"
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder={labels.emailPlaceholder}
                  />
                </div>
              </fieldset>
              {inviteUrl && (
                <div className="rounded-xl bg-mist dark:bg-muted p-3 text-xs">
                  <p role="status" className="select-all break-all">
                    {inviteUrl}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="mt-2 gap-1"
                    onClick={() => copyUrl(inviteUrl).catch(() => toast.error(labels.copyError))}
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? labels.copied : labels.copyLink}
                  </Button>
                </div>
              )}
            </div>
            <DialogFooter>
              {inviteUrl ? (
                <Button onClick={() => changeDialog(false)}>{messages.common.close}</Button>
              ) : (
                <Button onClick={handleCreate} disabled={creating || !companyId}>
                  {creating && <Loader2 className="size-4 animate-spin" />}
                  {labels.create}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {invitations.length === 0 ? (
        <p className="text-sm text-muted-foreground">{labels.empty}</p>
      ) : (
        <Table className="workspace-records">
          <TableHeader>
            <TableRow>
              <TableHead>{labels.company}</TableHead>
              <TableHead>{labels.label}</TableHead>
              <TableHead>{labels.status}</TableHead>
              <TableHead>{labels.opens}</TableHead>
              <TableHead>{labels.created}</TableHead>
              <TableHead className="text-right">{messages.supplierProfile.tableActions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invitations.map((inv) => (
              <TableRow key={inv.id}>
                <TableCell>{inv.companyName ?? inv.supplierCompanyId}</TableCell>
                <TableCell data-label={labels.label}>{inv.label ?? '—'}</TableCell>
                <TableCell data-label={labels.status}>
                  {labels.statusLabels[inv.status] ?? inv.status}
                </TableCell>
                <TableCell data-label={labels.opens}>{inv.linkOpenCount}</TableCell>
                <TableCell data-label={labels.created}>
                  {formatLocalizedDate(inv.createdAt, locale)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-wrap justify-start gap-2 xl:justify-end">
                    {inv.status !== 'converted' && (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={loadingId === inv.id}
                          aria-label={labels.regenerate}
                          title={labels.regenerate}
                          onClick={() => handleRegenerate(inv.id)}
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                          <span className="xl:hidden">{labels.regenerate}</span>
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              aria-label={labels.revoke}
                              title={labels.revoke}
                              disabled={loadingId === inv.id}
                            >
                              <Ban aria-hidden />
                              <span className="xl:hidden">{labels.revoke}</span>
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{labels.revoke}</AlertDialogTitle>
                              <AlertDialogDescription>{labels.confirmRevoke}</AlertDialogDescription>
                            </AlertDialogHeader>
                            <p className="rounded-xl bg-muted p-4 text-sm font-medium">
                              {inv.companyName ?? inv.supplierCompanyId}
                              {inv.label && ' · ' + inv.label}
                            </p>
                            <AlertDialogFooter>
                              <AlertDialogCancel>{messages.common.cancel}</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => handleRevoke(inv.id)}
                              >
                                {labels.revoke}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {pageCount > 1 && (
        <div className="flex justify-center gap-2">
          {page > 1 && (
            <Button variant="outline" size="sm" asChild>
              <a href={`/dashboard/referrals?${baseQuery}&invPage=${page - 1}`}>{labels.previous}</a>
            </Button>
          )}
          {page < pageCount && (
            <Button variant="outline" size="sm" asChild>
              <a href={`/dashboard/referrals?${baseQuery}&invPage=${page + 1}`}>{labels.next}</a>
            </Button>
          )}
        </div>
      )}
    </section>
  )
}
