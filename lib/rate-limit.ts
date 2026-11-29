import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { chatRateLimits } from '@/lib/db/schema'

function requestIdentity(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
  const secret = process.env.BETTER_AUTH_SECRET || 'development-only'
  return createHmac('sha256', secret).update(forwarded).digest('hex')
}

export async function enforceRateLimit(request: Request, scope: string, limit = 15, windowSeconds = 60) {
  const key = createHash('sha256').update(`${scope}:${requestIdentity(request)}`).digest('hex')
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
