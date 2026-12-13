import { randomUUID } from 'node:crypto'
import { and, desc, eq, like, or, sql, type SQL } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { posts } from '@/lib/db/schema'
import { fail, requireAdminApi, revalidateSite, uniqueSlug } from '@/lib/api'
import { parsePost } from '@/lib/post-input'

const listColumns = { id: posts.id, slug: posts.slug, title: posts.title, excerpt: posts.excerpt, featuredImage: posts.featuredImage, author: posts.author, category: posts.category, status: posts.status, publishedAt: posts.publishedAt, updatedAt: posts.updatedAt }

export async function GET(request: Request) {
  const denied = await requireAdminApi(); if (denied) return denied
  const url = new URL(request.url)
  const q = (url.searchParams.get('q') || '').trim().slice(0, 100).replace(/[%_\\]/g, '\\$&')
  const status = url.searchParams.get('status')
  const category = url.searchParams.get('category')
  const conditions: Array<SQL | undefined> = [
    q ? or(like(posts.title, `%${q}%`), like(posts.excerpt, `%${q}%`)) : undefined,
    status === 'draft' || status === 'published' ? eq(posts.status, status) : undefined,
    category ? eq(posts.category, category) : undefined,
  ].filter((c): c is SQL => Boolean(c))
  try {
    const rows = await db.select(listColumns).from(posts).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(posts.updatedAt)).limit(200)
    const categories = await db.select({ category: posts.category, count: sql<number>`count(*)`.mapWith(Number) }).from(posts).groupBy(posts.category)
    return NextResponse.json({ posts: rows, categories })
  } catch (error) { console.error('posts list failed', error); return fail('Unable to load posts.', 500) }
}

export async function POST(request: Request) {
  const denied = await requireAdminApi(); if (denied) return denied
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return fail('The request must be valid JSON.') }
  const input = parsePost(body)
  if ('error' in input) return fail(input.error)
  try {
    const id = randomUUID()
    const slug = await uniqueSlug(posts, posts.slug, posts.id, input.slugInput, `post-${id.slice(0, 8)}`)
    const publishedAt = input.status === 'published' ? input.publishedAt ?? new Date() : input.publishedAt
    await db.insert(posts).values({ id, slug, title: input.title, excerpt: input.excerpt, content: input.content, featuredImage: input.featuredImage, author: input.author, category: input.category, tags: input.tags, status: input.status, publishedAt, userId: 'site-admin' })
    const [row] = await db.select().from(posts).where(eq(posts.id, id)).limit(1)
    revalidateSite()
    return NextResponse.json(row, { status: 201 })
  } catch (error) { console.error('post create failed', error); return fail('Unable to save this post. Please try again.', 500) }
}
