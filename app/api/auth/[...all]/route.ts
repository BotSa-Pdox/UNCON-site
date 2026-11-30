import { toNextJsHandler } from 'better-auth/next-js'
import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { authUser } from '@/lib/db/schema'
import { constantTimeEqual, enforceKeyLimit, enforceRateLimit } from '@/lib/rate-limit'
import { sameOrigin } from '@/lib/api'

const handlers = toNextJsHandler(auth)
const noStore = { 'Cache-Control': 'no-store' }
const deny = (message: string, status: number, extra: Record<string, string> = {}) => NextResponse.json({ message }, { status, headers: { ...noStore, ...extra } })

// Only the endpoints this site actually uses are reachable; everything else Better Auth offers is switched off.
const allowedGet = new Set(['get-session', 'list-sessions', 'ok', 'error'])
const allowedPost = new Set(['sign-in/email', 'sign-up/email', 'sign-out', 'change-password', 'revoke-session', 'revoke-sessions', 'revoke-other-sessions'])
const authPath = (request: Request) => new URL(request.url).pathname.replace(/^\/api\/auth\/?/, '').replace(/\/+$/, '')

export async function GET(request: Request) {
  if (!allowedGet.has(authPath(request))) return deny('Not found.', 404)
  return handlers.GET(request)
}

export async function POST(request: Request) {
  const path = authPath(request)
  if (!allowedPost.has(path)) return deny('Not found.', 404)
  if (!(await sameOrigin(request.headers))) return deny('Request blocked.', 403)
  const pathname = `/${path}`
  try {
    // Slow down password guessing: per visitor, and per e-mail address across all visitors.
    if (path === 'sign-in/email') {
      let email = ''
      try { const body = await request.clone().json(); email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '' } catch { /* handled below */ }
      if (!(await enforceRateLimit(request, 'admin-signin', 8, 15 * 60)) || !(await enforceKeyLimit('admin-signin-email', email || 'none', 20, 15 * 60))) return deny('Too many sign-in attempts. Please wait 15 minutes and try again.', 429, { 'Retry-After': '900' })
    }
    if (path === 'sign-up/email' && !(await enforceRateLimit(request, 'admin-setup', 5, 60 * 60))) return deny('Too many attempts. Please try again later.', 429, { 'Retry-After': '3600' })
    if (path === 'change-password' && !(await enforceRateLimit(request, 'admin-password', 5, 15 * 60))) return deny('Too many attempts. Please try again later.', 429)
  } catch { return deny('Service temporarily unavailable.', 503) } // fail closed if the limiter cannot run
  if (pathname.endsWith('/sign-up/email')) {
    let body: { email?: unknown } = {}
    try { body = await request.clone().json() } catch { return NextResponse.json({ message: 'Invalid request.' }, { status: 400 }) }
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
    const setupToken = request.headers.get('x-admin-setup-token') || ''
    if (!allowedEmail || email !== allowedEmail || !process.env.ADMIN_SETUP_TOKEN || !constantTimeEqual(setupToken, process.env.ADMIN_SETUP_TOKEN)) {
      return NextResponse.json({ message: 'Account setup is unavailable.' }, { status: 403 })
    }
    const [existing] = await db.select({ id: authUser.id }).from(authUser).where(eq(authUser.email, allowedEmail)).limit(1)
    if (existing) return NextResponse.json({ message: 'Account setup is unavailable.' }, { status: 403 })
  }
  if (pathname.endsWith('/sign-in/email')) {
    let body: { email?: unknown } = {}
    try { body = await request.clone().json() } catch { return NextResponse.json({ message: 'Invalid request.' }, { status: 400 }) }
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    if (!process.env.ADMIN_EMAIL || email !== process.env.ADMIN_EMAIL.trim().toLowerCase()) {
      return NextResponse.json({ message: 'Unable to sign in with those credentials.' }, { status: 401 })
    }
  }
  return handlers.POST(request)
}
