import { toNextJsHandler } from 'better-auth/next-js'
import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { authUser } from '@/lib/db/schema'
import { constantTimeEqual } from '@/lib/rate-limit'

const handlers = toNextJsHandler(auth)
export const GET = handlers.GET

export async function POST(request: Request) {
  const pathname = new URL(request.url).pathname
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
