import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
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
  const expired = sql`${chatRateLimits.windowStart} <= UTC_TIMESTAMP(3) - INTERVAL ${windowSeconds} SECOND`
  // The transaction keeps the row locked between the upsert and the read.
  const count = await db.transaction(async (tx) => {
    // Order matters: MySQL assigns left to right, so the count must be updated before window_start.
    await tx.execute(sql`INSERT INTO ${chatRateLimits} (\`key\`, window_start, request_count) VALUES (${key}, UTC_TIMESTAMP(3), 1)
      ON DUPLICATE KEY UPDATE request_count = IF(${expired}, 1, request_count + 1), window_start = IF(${expired}, UTC_TIMESTAMP(3), window_start)`)
    const [row] = await tx.select({ count: chatRateLimits.requestCount }).from(chatRateLimits).where(eq(chatRateLimits.key, key)).limit(1)
    return row.count
  })
  return count <= limit
}

export function constantTimeEqual(left: string, right: string) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}
