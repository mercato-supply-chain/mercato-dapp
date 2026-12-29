'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Bell, Package, CheckCircle2, Loader2 } from 'lucide-react'
import { formatNotificationTime } from '@/lib/notifications'
import { useMounted } from '@/hooks/use-mounted'
import { useI18n } from '@/lib/i18n/provider'
import { useNotificationsContext } from '@/components/notifications/notifications-context'

export function NotificationDropdown() {
  const { t } = useI18n()
  const mounted = useMounted()
  const [isOpen, setIsOpen] = useState(false)
  const notificationsState = useNotificationsContext()
  if (!notificationsState) return null
  const { notifications, unreadCount, isLoading, error, refresh, markAsRead, markAllAsRead } =
    notificationsState

  const trigger = (
    <Button
      variant="ghost"
      size="icon"
      aria-label={
        unreadCount > 0
          ? `${t('notifications.ariaLabel')}, ${t('notifications.unreadCount', { count: unreadCount })}`
          : t('notifications.ariaLabel')
      }
      className="relative rounded-full"
      type="button"
    >
      <Bell className="h-5 w-5" aria-hidden />
      {unreadCount > 0 && (
        <span
          className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground"
          aria-hidden
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Button>
  )

  if (!mounted) return trigger

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[23rem] p-0 [overflow-wrap:anywhere]" sideOffset={8}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
          <span className="text-sm font-semibold">{t('notifications.title')}</span>
          {unreadCount > 0 && (
            <DropdownMenuItem
              className="rounded-full px-3 text-xs font-medium text-primary"
              onSelect={(event) => {
                event.preventDefault()
                void markAllAsRead()
              }}
            >
              {t('notifications.markAllRead')}
            </DropdownMenuItem>
          )}
        </div>
        {error && !isLoading && (
          <div className="space-y-2 p-4">
            <p role="alert" className="text-sm text-muted-foreground">
              {t('errorBoundary.description')}
            </p>
            <DropdownMenuItem
              className="w-fit font-medium text-primary"
              onSelect={(event) => {
                event.preventDefault()
                void refresh()
              }}
            >
              {t('errorBoundary.retry')}
            </DropdownMenuItem>
          </div>
        )}
        <div className="max-h-[55dvh] overflow-y-auto overscroll-contain">
          {isLoading ? (
            <div role="status" className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden />
              <span className="sr-only">{t('notifications.loading')}</span>
            </div>
          ) : notifications.length === 0 ? (
            !error && (
              <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
                <Bell className="size-8 text-primary" aria-hidden />
                <p>{t('notifications.empty')}</p>
              </div>
            )
          ) : (
            <ul className="divide-y">
              {notifications.map((n) => (
                <li key={n.id}>
                  <DropdownMenuItem asChild className="block rounded-none p-4">
                    <Link
                      href={n.link_url || '#'}
                      onClick={() => {
                        if (!n.read_at) void markAsRead(n.id)
                        setIsOpen(false)
                      }}
                      className={`transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                        !n.read_at ? 'bg-mist dark:bg-muted' : ''
                      }`}
                    >
                      <div className="flex gap-2">
                        <span className="mt-0.5 shrink-0 text-primary" aria-hidden>
                          {n.type.includes('milestone') ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Package className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium leading-snug">{n.title}</p>
                          {n.body && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>
                          )}
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatNotificationTime(n.created_at, t)}
                          </p>
                        </div>
                      </div>
                    </Link>
                  </DropdownMenuItem>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
