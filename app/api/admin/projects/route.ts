import { randomUUID } from 'node:crypto'
import { and, desc, eq, like, or, type SQL } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import { fail, requireAdminApi, revalidateSite, uniqueSlug } from '@/lib/api'
import { parseProject } from '@/lib/project-input'

export async function GET(request: Request) {
  const denied = await requireAdminApi(); if (denied) return denied
  const url = new URL(request.url)
  const q = (url.searchParams.get('q') || '').trim().slice(0, 100).replace(/[%_\\]/g, '\\$&')
  const status = url.searchParams.get('status')
  const conditions: Array<SQL | undefined> = [
    q ? or(like(projects.title, `%${q}%`), like(projects.location, `%${q}%`)) : undefined,
    status === 'draft' ? eq(projects.published, false) : status === 'published' ? eq(projects.published, true) : undefined,
  ].filter((c): c is SQL => Boolean(c))
  try {
    const rows = await db.select({ id: projects.id, slug: projects.slug, title: projects.title, imageUrl: projects.imageUrl, location: projects.location, status: projects.status, published: projects.published, updatedAt: projects.updatedAt }).from(projects).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(projects.updatedAt)).limit(200)
    return NextResponse.json({ projects: rows })
  } catch (error) { console.error('projects list failed', error); return fail('Unable to load projects.', 500) }
}

export async function POST(request: Request) {
  const denied = await requireAdminApi(); if (denied) return denied
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return fail('The request must be valid JSON.') }
  const input = parseProject(body)
  if ('error' in input) return fail(input.error)
  try {
    const id = randomUUID()
    const slug = await uniqueSlug(projects, projects.slug, projects.id, input.slugInput, `project-${id.slice(0, 8)}`)
    const { slugInput: _slugInput, ...values } = input
    await db.insert(projects).values({ ...values, id, slug, userId: 'site-admin' })
    const [row] = await db.select().from(projects).where(eq(projects.id, id)).limit(1)
    revalidateSite()
    return NextResponse.json(row, { status: 201 })
  } catch (error) { console.error('project create failed', error); return fail('Unable to save this project. Please try again.', 500) }
}
