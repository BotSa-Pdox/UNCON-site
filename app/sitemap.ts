import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site-url'
import { getPublishedPosts, getPublishedProjects } from '@/lib/site-data'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const [posts, projects] = await Promise.all([getPublishedPosts(500), getPublishedProjects(500)])
  return [
    ...['', '/about', '/projects', '/blog', '/communities', '/gallery', '/team', '/contact'].map((path) => ({ url: `${base}${path}` })),
    ...posts.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.publishedAt ?? undefined })),
    ...projects.map((p) => ({ url: `${base}/projects/${p.slug}`, lastModified: p.updatedAt })),
  ]
}
