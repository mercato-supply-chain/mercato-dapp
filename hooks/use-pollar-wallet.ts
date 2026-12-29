'use client'

import { useCallback, useEffect, useMemo, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { usePollarSession } from '@/providers/pollar-provider'
import { createClient } from '@/lib/supabase/client'
import { useI18n } from '@/lib/i18n/provider'

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

function messageFromUnknown(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (value instanceof Error && value.message.trim()) return value.message.trim()
  if (value && typeof value === 'object') {
    const record = value as { message?: unknown; error?: unknown }
    if (typeof record.message === 'string' && record.message.trim()) return record.message.trim()
    if (typeof record.error === 'string' && record.error.trim()) return record.error.trim()
  }
  return null
}

function syncFailureMessage(payload: unknown, status: number): string {
  const fromBody = messageFromUnknown(
    payload && typeof payload === 'object' ? (payload as { error?: unknown }).error : payload,
  )
  if (fromBody) return fromBody
  return status
    ? `Could not link Pollar to your Mercato account (${status})`
    : 'Could not link Pollar to your Mercato account'
}

export function usePollarWallet() {
  const supabase = useMemo(() => createClient(), [])
  const pollar = usePollarSession()
  const pollarRef = useRef(pollar)
  pollarRef.current = pollar
  const { t } = useI18n()
  const router = useRouter()
  const pathname = usePathname()
  const pollarSupabaseSyncCompletedRef = useRef<string | null>(null)
  const pollarSupabaseSyncInFlightRef = useRef<string | null>(null)
  const pollarSupabaseSyncFailedRef = useRef<string | null>(null)

  const connectPollarWallet = useCallback(async () => {
    if (!process.env.NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY) {
      toast.error(t('auth.pollarUnavailable'))
      return
    }

    const deadline = Date.now() + 4000
    while (Date.now() < deadline) {
      const latest = pollarRef.current
      if (latest.isConfigured && latest.isPollarEmbedReady) {
        if (latest.isAuthenticated) return
        latest.openLoginModal()
        return
      }
      await wait(50)
    }

    toast.error(t('auth.pollarUnavailable'))
  }, [t])

  useEffect(() => {
    if (!pollar.isAuthenticated || !pollar.verified || !pollar.session) return

    const accessToken = pollar.session.token?.accessToken
    if (!accessToken) return

    if (pollarSupabaseSyncCompletedRef.current === accessToken) return
    if (pollarSupabaseSyncInFlightRef.current === accessToken) return
    if (pollarSupabaseSyncFailedRef.current === accessToken) return

    let cancelled = false
    pollarSupabaseSyncInFlightRef.current = accessToken

    void (async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (cancelled) return

        if (user) {
          pollarSupabaseSyncCompletedRef.current = accessToken
          return
        }

        const session = pollar.session!
        const profile = pollar.getClient().getUserProfile()
        const mail = profile?.mail?.trim() ?? ''
        const uid = session.userId ?? session.clientSessionId ?? ''
        const firstName = profile?.first_name?.trim() ?? ''
        const lastName = profile?.last_name?.trim() ?? ''

        const res = await fetch('/api/auth/pollar-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accessToken,
            stellarPublicKey: pollar.walletAddress || undefined,
            email: mail || undefined,
            pollarUserId: uid || undefined,
            firstName: firstName || undefined,
            lastName: lastName || undefined,
          }),
        })

        const payload = (await res.json().catch(() => null)) as {
          error?: unknown
          token_hash?: string
        } | null

        if (cancelled) return

        if (!res.ok) {
          throw new Error(syncFailureMessage(payload, res.status))
        }

        const tokenHash = payload?.token_hash
        if (!tokenHash) {
          throw new Error('Sign-in response was incomplete')
        }

        const { error: otpError } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: 'magiclink',
        })

        if (cancelled) return

        if (otpError) throw otpError

        pollarSupabaseSyncCompletedRef.current = accessToken

        const {
          data: { user: signedInUser },
        } = await supabase.auth.getUser()
        let destination = '/dashboard'
        if (signedInUser) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('user_type')
            .eq('id', signedInUser.id)
            .single()
          if (!profile?.user_type) {
            destination = '/settings?onboarding=1'
          }
        }

        router.refresh()
        if (pathname.startsWith('/auth/login') || pathname.startsWith('/auth/sign-up')) {
          router.push(destination)
        } else if (destination.includes('onboarding=1') && !pathname.startsWith('/settings')) {
          router.push(destination)
        }
      } catch (error) {
        pollarSupabaseSyncCompletedRef.current = null
        pollarSupabaseSyncFailedRef.current = accessToken
        const message = messageFromUnknown(error) ?? 'Sign-in failed'
        console.warn(`[pollar-wallet] Pollar ↔ Supabase sync failed: ${message}`)
        toast.error(message)
      } finally {
        pollarSupabaseSyncInFlightRef.current = null
      }
    })()

    return () => {
      cancelled = true
    }
  }, [
    pathname,
    pollar.isAuthenticated,
    pollar.verified,
    pollar.session,
    pollar.walletAddress,
    router,
    supabase,
  ])

  const clearPollarSyncRefs = useCallback(() => {
    pollarSupabaseSyncCompletedRef.current = null
    pollarSupabaseSyncInFlightRef.current = null
    pollarSupabaseSyncFailedRef.current = null
  }, [])

  const provisionPollarWallet = useCallback(
    () => pollar.provisionWallet(),
    [pollar.provisionWallet],
  )

  return {
    connectPollarWallet,
    clearPollarSyncRefs,
    provisionPollarWallet,
    walletSetupStatus: pollar.walletSetupStatus,
  }
}
