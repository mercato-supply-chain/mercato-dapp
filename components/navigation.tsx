'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signOutApp } from '@/lib/auth/sign-out-app'
import { useOptionalWallet } from '@/hooks/use-wallet'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { MobileNavSheet } from '@/components/navigation/mobile-nav-sheet'
import { MercatoWordmark } from '@/components/mercato-logo'
import { NavLinks } from '@/components/navigation/nav-links'
import { PublicNavLinks } from '@/components/navigation/public-nav-links'
import { UserNav } from '@/components/navigation/user-nav'
import { NotificationDropdown } from '@/components/notifications/notification-dropdown'
import { LanguageSwitcher } from '@/components/language-switcher'
import { useI18n } from '@/lib/i18n/provider'
import { useNavAuth } from '@/components/providers/nav-auth-provider'
import { needsOnboarding } from '@/lib/profile/onboarding'

const NAV_HEIGHT_PX = 64

export function Navigation({ dashboard = false }: { dashboard?: boolean } = {}) {
  const router = useRouter()
  const { t } = useI18n()
  const { user, profile, ready: authReady, clear: clearNavAuth } = useNavAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  const wallet = useOptionalWallet()

  const handleLogout = async () => {
    clearNavAuth()
    const disconnectSignsOutApp = wallet?.provider === 'pollar'
    if (wallet) {
      try {
        await wallet.handleDisconnect()
      } catch (e) {
        console.error('[Navigation] wallet disconnect during logout failed', e)
      }
    }
    if (!disconnectSignsOutApp) {
      try {
        await signOutApp()
      } catch (e) {
        console.error('[Navigation] signOutApp failed', e)
      }
    }
    router.replace('/')
    router.refresh()
  }

  const isAuthenticated = authReady && !!user
  const settingUp = isAuthenticated && needsOnboarding(profile?.user_type)
  const closeMobile = () => setMobileOpen(false)
  const logoHref = !isAuthenticated ? '/' : settingUp ? '/settings?onboarding=1' : '/dashboard'
  const walletProps = wallet
    ? {
        isConnected: wallet.isConnected,
        address: wallet.walletInfo?.address,
        truncatedAddress: wallet.truncatedAddress,
        onConnect: wallet.handleConnect,
        onConnectPollar: wallet.connectPollarWallet,
        onDisconnect: wallet.handleDisconnect,
        provider: wallet.provider,
        status: wallet.status,
        isEmbedded: wallet.isEmbedded,
      }
    : undefined

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 w-full border-b border-border/70 bg-background">
        <div className={`flex h-16 items-center justify-between gap-2 ${dashboard ? 'px-5 sm:px-8' : 'market-wrap'}`}>
          <div className="flex min-w-0 items-center gap-4 xl:gap-12 2xl:gap-16">
            <Link href={logoHref} className="shrink-0 rounded-md outline-offset-4">
              <MercatoWordmark />
            </Link>
            {authReady &&
              !settingUp &&
              (isAuthenticated ? (
                <NavLinks variant="desktop" />
              ) : (
                <PublicNavLinks variant="desktop" />
              ))}
          </div>

          <div className="flex items-center gap-0 sm:gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            {isAuthenticated && !settingUp && <NotificationDropdown />}
            <div className="hidden items-center gap-2 md:flex md:gap-3">
              {authReady && !isAuthenticated && (
                <>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/auth/login">{t('nav.login')}</Link>
                  </Button>
                  <Button size="sm" asChild className="h-10 rounded-full bg-evergreen px-5 text-white hover:bg-pine">
                    <Link href="/auth/sign-up">{t('nav.getStarted')}</Link>
                  </Button>
                </>
              )}
              {authReady && isAuthenticated && (
                <UserNav
                  variant="desktop"
                  user={user}
                  profile={profile}
                  onLogout={handleLogout}
                  wallet={walletProps}
                />
              )}
            </div>

            <div className="flex items-center gap-1.5 lg:hidden">
              <MobileNavSheet
                open={mobileOpen}
                onOpenChange={setMobileOpen}
                menuLabel={t('nav.openMenu')}
              >
                <nav className="flex flex-col gap-4" aria-label={t('nav.main')}>
                  {authReady && !settingUp ? (
                    <>
                      {isAuthenticated ? (
                        <NavLinks variant="mobile" onNavigate={closeMobile} />
                      ) : (
                        <PublicNavLinks variant="mobile" onNavigate={closeMobile} />
                      )}
                      <div className="my-2 border-t border-border" />
                    </>
                  ) : null}
                  <UserNav
                    variant="mobile"
                    user={authReady ? user : null}
                    profile={profile}
                    onLogout={handleLogout}
                    wallet={isAuthenticated ? walletProps : undefined}
                  />
                </nav>
              </MobileNavSheet>
            </div>
          </div>
        </div>
      </header>
      <div className="shrink-0" style={{ height: NAV_HEIGHT_PX }} aria-hidden />
    </>
  )
}
