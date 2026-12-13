import { and, asc, desc, eq, lte, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { communities, galleryImages, posts, projects, siteContent, teamMembers } from '@/lib/db/schema'
import { pageDefaults, type PageCopy } from '@/lib/page-content'

export { pageDefaults } from '@/lib/page-content'

async function safe<T>(label: string, fallback: T, run: () => Promise<T>): Promise<T> {
  try { return await run() } catch (error) { console.error(`${label} failed:`, error); return fallback }
}

export function getPageCopy(section: string): Promise<PageCopy> {
  const defaults = (pageDefaults[section] ?? {}) as PageCopy
  return safe('getPageCopy', defaults, async () => {
    const [row] = await db.select().from(siteContent).where(eq(siteContent.section, section)).limit(1)
    return { ...defaults, ...(row?.content as Partial<PageCopy> | undefined) }
  })
}

// A post is public when it is published and its publish date has arrived (future dates act as scheduling).
const livePost = () => and(eq(posts.status, 'published'), lte(posts.publishedAt, sql`now(3)`))
const listColumns = { id: posts.id, slug: posts.slug, title: posts.title, excerpt: posts.excerpt, featuredImage: posts.featuredImage, author: posts.author, category: posts.category, publishedAt: posts.publishedAt }

export type PostCard = Awaited<ReturnType<typeof getPublishedPosts>>[number]

export function getPublishedPosts(limit = 60) {
  return safe('getPublishedPosts', [], () => db.select(listColumns).from(posts).where(livePost()).orderBy(desc(posts.publishedAt)).limit(limit))
}

export function getPostBySlug(slug: string) {
  return safe('getPostBySlug', null, async () => (await db.select().from(posts).where(and(eq(posts.slug, slug), livePost())).limit(1))[0] ?? null)
}

export function getRelatedPosts(post: { id: string; category: string }, limit = 3) {
  return safe('getRelatedPosts', [], async () => {
    const same = await db.select(listColumns).from(posts).where(and(livePost(), ne(posts.id, post.id), eq(posts.category, post.category))).orderBy(desc(posts.publishedAt)).limit(limit)
    if (same.length >= limit) return same
    const more = await db.select(listColumns).from(posts).where(and(livePost(), ne(posts.id, post.id), ne(posts.category, post.category))).orderBy(desc(posts.publishedAt)).limit(limit - same.length)
    return [...same, ...more]
  })
}

export function getPostsBySlugs(slugs: string[]) {
  if (!slugs.length) return Promise.resolve([] as PostCard[])
  return safe('getPostsBySlugs', [] as PostCard[], async () => {
    const rows = await db.select(listColumns).from(posts).where(livePost())
    return slugs.map((slug) => rows.find((row) => row.slug === slug)).filter((row): row is PostCard => Boolean(row))
  })
}

export function getPublishedProjects(limit = 60) {
  return safe('getPublishedProjects', [], () => db.select().from(projects).where(eq(projects.published, true)).orderBy(desc(projects.createdAt)).limit(limit))
}

export function getProjectBySlug(slug: string) {
  return safe('getProjectBySlug', null, async () => (await db.select().from(projects).where(and(eq(projects.slug, slug), eq(projects.published, true))).limit(1))[0] ?? null)
}

export function getPublishedCommunities() {
  return safe('getPublishedCommunities', [], () => db.select().from(communities).where(eq(communities.published, true)).orderBy(asc(communities.name)))
}

export function getPublishedGallery() {
  return safe('getPublishedGallery', [], () => db.select().from(galleryImages).where(eq(galleryImages.published, true)).orderBy(desc(galleryImages.createdAt)))
}

export function getPublishedTeam() {
  return safe('getPublishedTeam', [], () => db.select().from(teamMembers).where(eq(teamMembers.published, true)).orderBy(asc(teamMembers.sortOrder)))
}

/** Normalise legacy status values ("active") into the two the admin now offers. */
export const projectStatus = (status: string) => (status === 'completed' ? 'completed' : 'ongoing')
