import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site-url'
import { getPublishedPosts, getPublishedProjects } from '@/lib/site-data'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const [posts, projects] = await Promise.all([getPublishedPosts(500), getPublishedProjects(500)])
  return [
    ...['', '/about', '/projects', '/blog', '/communities', '/gallery', '/team', '/propose', '/contact'].map((path) => ({ url: `${base}${path}`, lastModified: new Date(), changeFrequency: (path === '' || path === '/blog' ? 'weekly' : 'monthly') as 'weekly' | 'monthly', priority: path === '' ? 1 : 0.8 })),
    ...posts.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.publishedAt ?? undefined })),
    ...projects.map((p) => ({ url: `${base}/projects/${p.slug}`, lastModified: p.updatedAt })),
  ]
}
