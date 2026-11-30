import { cleanImage, cleanList, cleanText } from '@/lib/api'

export type ProjectInput = {
  title: string; slugInput: string; description: string; excerpt: string; category: string; status: 'ongoing' | 'completed'; location: string
  duration: string; imageUrl: string; gallery: string[]; objectives: string[]; activities: string[]; relatedPosts: string[]; published: boolean
}

export function parseProject(body: Record<string, unknown>): ProjectInput | { error: string } {
  const title = cleanText(body.title, 180)
  if (!title) return { error: 'Please add a project title.' }
  const description = cleanText(body.description, 8000)
  const status = body.status === 'completed' ? 'completed' : 'ongoing'
  const gallery = (Array.isArray(body.gallery) ? body.gallery : []).map(cleanImage).filter(Boolean).slice(0, 24)
  const summary = cleanText(body.excerpt, 400) || (description.length > 200 ? description.slice(0, 200).replace(/\s+\S*$/, '') + '…' : description)
  return {
    title, slugInput: cleanText(body.slug, 120) || title, description, excerpt: summary,
    category: cleanText(body.category, 60) || 'Community', status, location: cleanText(body.location, 120),
    duration: cleanText(body.duration, 80), imageUrl: cleanImage(body.imageUrl), gallery,
    objectives: cleanList(body.objectives, 20, 300), activities: cleanList(body.activities, 30, 300),
    relatedPosts: cleanList(body.relatedPosts, 12, 140), published: body.published === true,
  }
}
