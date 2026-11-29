import { and, asc, desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { communities, galleryImages, projects, siteContent, teamMembers } from '@/lib/db/schema'
import { pageDefaults, type PageCopy } from '@/lib/page-content'

export { pageDefaults } from '@/lib/page-content'

export async function getPageCopy(section: string): Promise<PageCopy> {
  const defaults = (pageDefaults[section] ?? {}) as PageCopy
  try {
    const [row] = await db.select().from(siteContent).where(eq(siteContent.section, section)).limit(1)
    return { ...defaults, ...(row?.content as Partial<PageCopy> | undefined) }
  } catch (error) {
    console.error('getPageCopy failed:', error)
    return defaults
  }
}

export async function getPublishedProjects() {
  try { return await db.select().from(projects).where(eq(projects.published, true)).orderBy(desc(projects.createdAt)) } catch { return [] }
}

export async function getPublishedCommunities() {
  try { return await db.select().from(communities).where(eq(communities.published, true)).orderBy(asc(communities.name)) } catch { return [] }
}

export async function getPublishedGallery() {
  try { return await db.select().from(galleryImages).where(eq(galleryImages.published, true)).orderBy(desc(galleryImages.createdAt)) } catch { return [] }
}

export async function getPublishedTeam() {
  try { return await db.select().from(teamMembers).where(eq(teamMembers.published, true)).orderBy(asc(teamMembers.sortOrder)) } catch { return [] }
}
