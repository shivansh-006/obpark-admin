import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { hasValidAdminSession, sanitizeRedirectTarget } from '@/lib/session-middleware'

function clearSessionCookies(response: NextResponse) {
  const isProd = process.env.NODE_ENV === 'production'
  const cookieOptions = {
    path: '/',
    ...(isProd ? { domain: '.obpark.in' } : {}),
  }
  response.cookies.delete({ name: 'admin_session', ...cookieOptions })
  response.cookies.delete({ name: 'refreshToken', ...cookieOptions })
  return response
}

export async function middleware(request: NextRequest) {
  const url = request.nextUrl
  const path = url.pathname

  // Verify signed admin_session (and refreshToken if present) cryptographically
  const hasSession = await hasValidAdminSession(request.cookies)
  const hasStaleCookies =
    !hasSession &&
    (request.cookies.has('admin_session') || request.cookies.has('refreshToken'))

  // 1. Root route: Landing page logic
  if (path === '/') {
    if (hasSession) {
      return NextResponse.redirect(new URL('/admin', request.url))
    }
    const response = NextResponse.redirect(new URL('/login', request.url))
    return hasStaleCookies ? clearSessionCookies(response) : response
  }

  // 2. Login page
  if (path === '/login') {
    const isSessionExpired = url.searchParams.get('session_expired') === 'true'
    if (isSessionExpired || hasStaleCookies) {
      return clearSessionCookies(NextResponse.next())
    }

    if (hasSession) {
      // Already authenticated, redirect to /admin or requested 'next' target
      const destination = sanitizeRedirectTarget(url.searchParams.get('next'))
      return NextResponse.redirect(new URL(destination, request.url))
    }
    return NextResponse.next()
  }

  // 3. Public vendor dispatch portal (magic link, zero auth required)
  if (path.startsWith('/dispatch')) {
    return NextResponse.next()
  }

  // 4. Protected admin routes
  if (path.startsWith('/admin')) {
    if (!hasSession) {
      const loginUrl = new URL('/login', request.url)
      const currentFullUrl = path + (url.search || '')
      loginUrl.searchParams.set('next', currentFullUrl)
      const response = NextResponse.redirect(loginUrl)
      return hasStaleCookies ? clearSessionCookies(response) : response
    }
    return NextResponse.next()
  }

  // 5. Any other non-static route
  if (!hasSession) {
    const response = NextResponse.redirect(new URL('/login', request.url))
    return hasStaleCookies ? clearSessionCookies(response) : response
  }

  return NextResponse.redirect(new URL('/admin', request.url))
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api (API proxy / routes)
     * - uploads, fonts (static media & font files)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt
     * - static file extensions (svg, png, jpg, jpeg, gif, webp, css, js, otf, ttf, woff, woff2, etc.)
     */
    '/((?!api|uploads|fonts|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js|ico|otf|ttf|woff|woff2|eot)$).*)',
  ],
}
