// Form types and converters shared by the admin pages (server) and editors (client). Kept out of 'use client' files on purpose.

export type PostForm = {
  id?: string; title: string; slug: string; content: string; excerpt: string; featuredImage: string; author: string
  category: string; tags: string; status: 'draft' | 'published'; publishedAt: string
}

export const toLocalInput = (value: string | Date | null | undefined) => {
  if (!value) return ''
  const d = new Date(value); if (Number.isNaN(d.getTime())) return ''
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export const emptyPost = (): PostForm => ({ title: '', slug: '', content: '', excerpt: '', featuredImage: '', author: 'UNCON', category: 'Latest', tags: '', status: 'draft', publishedAt: '' })
export const postToForm = (p: { id: string; title: string; slug: string; content: string; excerpt: string; featuredImage: string; author: string; category: string; tags: string[]; status: string; publishedAt: string | Date | null }): PostForm =>
  ({ id: p.id, title: p.title, slug: p.slug, content: p.content, excerpt: p.excerpt, featuredImage: p.featuredImage, author: p.author, category: p.category, tags: p.tags.join(', '), status: p.status === 'published' ? 'published' : 'draft', publishedAt: toLocalInput(p.publishedAt) })


export type ProjectForm = {
  id?: string; title: string; slug: string; description: string; imageUrl: string; gallery: string[]; objectives: string; activities: string
  location: string; duration: string; status: 'ongoing' | 'completed'; relatedPosts: string[]; published: boolean
}
export const emptyProject = (): ProjectForm => ({ title: '', slug: '', description: '', imageUrl: '', gallery: [], objectives: '', activities: '', location: '', duration: '', status: 'ongoing', relatedPosts: [], published: false })
export const projectToForm = (p: { id: string; title: string; slug: string; description: string; imageUrl: string; gallery: string[]; objectives: string[]; activities: string[]; location: string; duration: string; status: string; relatedPosts: string[]; published: boolean }): ProjectForm =>
  ({ id: p.id, title: p.title, slug: p.slug, description: p.description, imageUrl: p.imageUrl, gallery: p.gallery, objectives: p.objectives.join('\n'), activities: p.activities.join('\n'), location: p.location, duration: p.duration, status: p.status === 'completed' ? 'completed' : 'ongoing', relatedPosts: p.relatedPosts, published: p.published })

