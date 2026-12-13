import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { posts } from '@/lib/db/schema'
import { fail, requireAdminApi, revalidateSite, uniqueSlug } from '@/lib/api'
import { parsePost } from '@/lib/post-input'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_request: Request, { params }: Ctx) {
  const denied = await requireAdminApi(); if (denied) return denied
  const { id } = await params
  const [row] = await db.select().from(posts).where(eq(posts.id, id)).limit(1)
  return row ? NextResponse.json(row) : fail('Post not found.', 404)
}

export async function PUT(request: Request, { params }: Ctx) {
  const denied = await requireAdminApi(); if (denied) return denied
  const { id } = await params
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return fail('The request must be valid JSON.') }
  const input = parsePost(body)
  if ('error' in input) return fail(input.error)
  try {
    const [existing] = await db.select().from(posts).where(eq(posts.id, id)).limit(1)
    if (!existing) return fail('Post not found.', 404)
    const slug = await uniqueSlug(posts, posts.slug, posts.id, input.slugInput, existing.slug, id)
    const publishedAt = input.status === 'published' ? input.publishedAt ?? existing.publishedAt ?? new Date() : input.publishedAt ?? existing.publishedAt
    await db.update(posts).set({ slug, title: input.title, excerpt: input.excerpt, content: input.content, featuredImage: input.featuredImage, author: input.author, category: input.category, tags: input.tags, status: input.status, publishedAt, updatedAt: new Date() }).where(eq(posts.id, id))
    const [row] = await db.select().from(posts).where(eq(posts.id, id)).limit(1)
    revalidateSite()
    return NextResponse.json(row)
  } catch (error) { console.error('post update failed', error); return fail('Unable to save this post. Please try again.', 500) }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const denied = await requireAdminApi(); if (denied) return denied
  const { id } = await params
  const [deleted] = await db.delete(posts).where(eq(posts.id, id))
  if (!deleted.affectedRows) return fail('Post not found.', 404)
  revalidateSite()
  return NextResponse.json({ ok: true })
}
