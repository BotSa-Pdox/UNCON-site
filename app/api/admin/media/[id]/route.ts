import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { media } from '@/lib/db/schema'
import { cleanText, fail, requireAdminApi, revalidateSite } from '@/lib/api'

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, { params }: Ctx) {
  const denied = await requireAdminApi(); if (denied) return denied
  const { id } = await params
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return fail('The request must be valid JSON.') }
  const updated = await db.update(media).set({ alt: cleanText(body.alt, 300) }).where(eq(media.id, id)).returning({ id: media.id })
  return updated.length ? NextResponse.json({ ok: true }) : fail('Image not found.', 404)
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const denied = await requireAdminApi(); if (denied) return denied
  const { id } = await params
  const deleted = await db.delete(media).where(eq(media.id, id)).returning({ id: media.id })
  if (!deleted.length) return fail('Image not found.', 404)
  revalidateSite()
  return NextResponse.json({ ok: true })
}
