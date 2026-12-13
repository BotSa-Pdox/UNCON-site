import { randomUUID } from 'node:crypto'
import { desc, like, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { media } from '@/lib/db/schema'
import { cleanText, fail, requireAdminApi } from '@/lib/api'
import { sniffImage } from '@/lib/image-sniff'

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024 // stays under Vercel's ~4.5 MB request limit

export async function GET(request: Request) {
  const denied = await requireAdminApi(); if (denied) return denied
  const q = (new URL(request.url).searchParams.get('q') || '').trim().slice(0, 80).replace(/[%_\\]/g, '\\$&')
  const rows = await db.select({ id: media.id, filename: media.filename, mime: media.mime, size: media.size, alt: media.alt, createdAt: media.createdAt })
    .from(media).where(q ? like(media.filename, `%${q}%`) : undefined).orderBy(desc(media.createdAt)).limit(300)
  const [{ total }] = await db.select({ total: sql<number>`coalesce(sum(${media.size}), 0)`.mapWith(Number) }).from(media)
  return NextResponse.json({ items: rows.map((row) => ({ ...row, url: `/api/media/${row.id}` })), totalBytes: total })
}

export async function POST(request: Request) {
  const denied = await requireAdminApi(); if (denied) return denied
  let form: FormData
  try { form = await request.formData() } catch { return fail('Please choose an image to upload.') }
  const file = form.get('file')
  if (!(file instanceof File) || !file.size) return fail('Please choose an image to upload.')
  if (file.size > MAX_UPLOAD_BYTES) return fail('That image is larger than 4 MB. Please choose a smaller one.', 413)
  const bytes = Buffer.from(await file.arrayBuffer())
  const kind = sniffImage(bytes)
  if (!kind) return fail('Only JPG, PNG, WebP or GIF images can be uploaded.', 415)
  const base = cleanText(file.name, 120).replace(/\.[^.]+$/, '').replace(/[^\w\- ]+/g, '').trim() || 'image'
  try {
    const id = randomUUID()
    await db.insert(media).values({ id, filename: `${base}.${kind.ext}`, mime: kind.mime, size: bytes.length, data: bytes, alt: cleanText(form.get('alt'), 300) })
    return NextResponse.json({ id, url: `/api/media/${id}`, filename: `${base}.${kind.ext}`, size: bytes.length, alt: '' }, { status: 201 })
  } catch (error) { console.error('media upload failed', error); return fail('The image could not be saved. Please try again.', 500) }
}
