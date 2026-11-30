import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { media } from '@/lib/db/schema'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('Not found', { status: 404 })
  const etag = `"${id}"`
  // Uploaded images never change (a new upload gets a new id), so browsers and CDNs may keep them for a year.
  const headers = { 'Cache-Control': 'public, max-age=31536000, immutable', ETag: etag }
  if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers })
  const [row] = await db.select({ mime: media.mime, data: media.data }).from(media).where(eq(media.id, id)).limit(1)
  if (!row) return new Response('Not found', { status: 404 })
  return new Response(new Uint8Array(row.data), { headers: { ...headers, 'Content-Type': row.mime, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cross-Origin-Resource-Policy': 'cross-origin', 'Content-Disposition': 'inline' } })
}
