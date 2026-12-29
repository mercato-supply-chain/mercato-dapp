import { updateSession } from '@/lib/supabase/proxy'
import { type NextRequest } from 'next/server'
import { coerceLocale, localeCookieName } from '@/lib/i18n/config'
import { getEventBySlug } from '@/lib/events/config'

export async function proxy(request: NextRequest) {
  const { searchParams, pathname } = request.nextUrl
  const explicit = coerceLocale(searchParams.get('lang') || searchParams.get('locale'))
  // Render the QR landing page in its event language on the first visit.
  const event = pathname.startsWith('/events/') && !coerceLocale(request.cookies.get(localeCookieName)?.value)
    ? getEventBySlug(pathname.slice('/events/'.length))
    : undefined
  const lang = explicit ?? event?.defaultLocale

  if (lang) {
    request.cookies.set(localeCookieName, lang)
  }

  const response = await updateSession(request)

  if (lang && (explicit || !request.headers.has('next-router-prefetch'))) {
    response.cookies.set(localeCookieName, lang, {
      path: '/',
      maxAge: 31536000,
      sameSite: 'lax',
    })
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
