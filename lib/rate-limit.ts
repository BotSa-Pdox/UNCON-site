import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { chatRateLimits } from '@/lib/db/schema'

function requestIdentity(request: Request) {
  // Prefer headers set by the hosting platform; a client cannot forge these behind Vercel.
  const forwarded = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip')?.trim()
    || request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
  const secret = process.env.BETTER_AUTH_SECRET || 'development-only'
  return createHmac('sha256', secret).update(forwarded).digest('hex')
}

/** Count a hit for a fixed key (e.g. one login e-mail across all IP addresses). Returns false once over the limit. */
export async function enforceKeyLimit(scope: string, subject: string, limit: number, windowSeconds: number) {
  return hit(createHash('sha256').update(`${scope}:${subject}`).digest('hex'), limit, windowSeconds)
}

export async function enforceRateLimit(request: Request, scope: string, limit = 15, windowSeconds = 60) {
  return hit(createHash('sha256').update(`${scope}:${requestIdentity(request)}`).digest('hex'), limit, windowSeconds)
}

async function hit(key: string, limit: number, windowSeconds: number) {
  const [row] = await db.insert(chatRateLimits).values({ key, windowStart: new Date(), requestCount: 1 })
    .onConflictDoUpdate({ target: chatRateLimits.key, set: {
      windowStart: sql`CASE WHEN ${chatRateLimits.windowStart} <= NOW() - (${windowSeconds} * INTERVAL '1 second') THEN NOW() ELSE ${chatRateLimits.windowStart} END`,
      requestCount: sql`CASE WHEN ${chatRateLimits.windowStart} <= NOW() - (${windowSeconds} * INTERVAL '1 second') THEN 1 ELSE ${chatRateLimits.requestCount} + 1 END`,
    } }).returning({ count: chatRateLimits.requestCount })
  return row.count <= limit
}

export function constantTimeEqual(left: string, right: string) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}
