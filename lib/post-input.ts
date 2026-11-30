import { cleanDate, cleanImage, cleanList, cleanText } from '@/lib/api'
import { makeExcerpt, sanitizeContent } from '@/lib/sanitize'

export type PostInput = {
  title: string; slugInput: string; content: string; excerpt: string; featuredImage: string; author: string
  category: string; tags: string[]; status: 'draft' | 'published'; publishedAt: Date | null
}

export function parsePost(body: Record<string, unknown>): PostInput | { error: string } {
  const title = cleanText(body.title, 180)
  if (!title) return { error: 'Please add a title.' }
  const content = sanitizeContent(typeof body.content === 'string' ? body.content.slice(0, 400_000) : '')
  const status = body.status === 'published' ? 'published' : 'draft'
  if (status === 'published' && !content.replace(/<[^>]+>/g, '').trim() && !/<img/i.test(content)) return { error: 'Please write some content before publishing.' }
  return {
    title, slugInput: cleanText(body.slug, 120) || title, content,
    excerpt: cleanText(body.excerpt, 300) || makeExcerpt(content),
    featuredImage: cleanImage(body.featuredImage), author: cleanText(body.author, 80) || 'UNCON',
    category: cleanText(body.category, 60) || 'Latest', tags: cleanList(body.tags, 12, 40),
    status, publishedAt: cleanDate(body.publishedAt),
  }
}
