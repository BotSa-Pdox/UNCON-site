import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { projectProposals } from '@/lib/db/schema'
import { fail, isAdmin } from '@/lib/api'

const statuses = ['new', 'reviewing', 'accepted', 'declined']

export async function PATCH(request: Request) {
  if (!await isAdmin()) return fail('Please sign in as the site administrator.', 401)
  const b = await request.json().catch(() => null)
  if (!b || typeof b.id !== 'string' || !statuses.includes(b.status)) return fail('Invalid request.')
  await db.update(projectProposals).set({ status: b.status }).where(eq(projectProposals.id, b.id))
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: Request) {
  if (!await isAdmin()) return fail('Please sign in as the site administrator.', 401)
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return fail('Missing proposal id.')
  await db.delete(projectProposals).where(eq(projectProposals.id, id))
  return NextResponse.json({ ok: true })
}
