import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import { fail, requireAdminApi, revalidateSite, uniqueSlug } from '@/lib/api'
import { parseProject } from '@/lib/project-input'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_request: Request, { params }: Ctx) {
  const denied = await requireAdminApi(); if (denied) return denied
  const { id } = await params
  const [row] = await db.select().from(projects).where(eq(projects.id, id)).limit(1)
  return row ? NextResponse.json(row) : fail('Project not found.', 404)
}

export async function PUT(request: Request, { params }: Ctx) {
  const denied = await requireAdminApi(); if (denied) return denied
  const { id } = await params
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return fail('The request must be valid JSON.') }
  const input = parseProject(body)
  if ('error' in input) return fail(input.error)
  try {
    const [existing] = await db.select({ slug: projects.slug }).from(projects).where(eq(projects.id, id)).limit(1)
    if (!existing) return fail('Project not found.', 404)
    const slug = await uniqueSlug(projects, projects.slug, projects.id, input.slugInput, existing.slug, id)
    const { slugInput: _slugInput, ...values } = input
    await db.update(projects).set({ ...values, slug, updatedAt: new Date() }).where(eq(projects.id, id))
    const [row] = await db.select().from(projects).where(eq(projects.id, id)).limit(1)
    revalidateSite()
    return NextResponse.json(row)
  } catch (error) { console.error('project update failed', error); return fail('Unable to save this project. Please try again.', 500) }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const denied = await requireAdminApi(); if (denied) return denied
  const { id } = await params
  const [deleted] = await db.delete(projects).where(eq(projects.id, id))
  if (!deleted.affectedRows) return fail('Project not found.', 404)
  revalidateSite()
  return NextResponse.json({ ok: true })
}
