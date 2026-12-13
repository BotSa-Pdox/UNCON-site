import { randomUUID } from 'node:crypto'
import { and, desc, eq, ne } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { chatSettings, communities, contactSubmissions, galleryImages, knowledgeEntries, siteContent, teamMembers } from '@/lib/db/schema'
import { createEmbeddings, splitIntoChunks } from '@/lib/knowledge'
import { pageDefaults } from '@/lib/site-data'
import { isPrivateAddress } from '@/lib/net-guard'
import { cleanImage, cleanText, fail, isAdmin, revalidateSite } from '@/lib/api'

export const maxDuration = 60
const validResources = ['pages', 'communities', 'gallery', 'team', 'knowledge', 'contacts', 'assistant']

export async function GET(_request: Request, { params }: { params: Promise<{ resource: string }> }) {
  if (!await isAdmin()) return fail('Please sign in as the site administrator.', 401)
  const { resource } = await params
  if (!validResources.includes(resource)) return fail('Unknown content section.', 404)
  try {
    let data: unknown
    switch (resource) {
      case 'pages': {
        const rows = await db.select({ section: siteContent.section, content: siteContent.content }).from(siteContent)
        data = Object.fromEntries(Object.entries(pageDefaults).concat([['home', { eyebrow: 'Community, connected.', title: 'The future looks better when we build it together.', intro: 'We connect people, ideas and resources to make locally led change possible.', body: '' }]]).map(([key, value]) => [key, rows.find((row) => row.section === key)?.content || value]))
        break
      }
      case 'communities': data = await db.select().from(communities).orderBy(desc(communities.createdAt)); break
      case 'gallery': data = await db.select().from(galleryImages).orderBy(desc(galleryImages.createdAt)); break
      case 'team': data = await db.select().from(teamMembers).orderBy(teamMembers.sortOrder); break
      case 'knowledge': data = await db.select({ id: knowledgeEntries.id, title: knowledgeEntries.title, sourceType: knowledgeEntries.sourceType, sourceUrl: knowledgeEntries.sourceUrl, content: knowledgeEntries.content, chunks: knowledgeEntries.chunks, enabled: knowledgeEntries.enabled }).from(knowledgeEntries).orderBy(desc(knowledgeEntries.updatedAt)); break
      case 'contacts': data = await db.select().from(contactSubmissions).orderBy(desc(contactSubmissions.createdAt)).limit(200); break
      case 'assistant': {
        const [current] = await db.select().from(chatSettings).where(eq(chatSettings.id, 'default')).limit(1)
        data = current || { id: 'default', botName: 'UNCON Guide', welcomeMessage: 'Hi, I’m here to help you learn about UNCON.', systemPrompt: 'Answer visitors using only approved UNCON information. Never invent details; point unanswered questions to /contact.', enabled: true }
        break
      }
    }
    return NextResponse.json(data)
  } catch { return fail('Unable to load this content right now.', 500) }
}

export async function PUT(request: Request, { params }: { params: Promise<{ resource: string }> }) {
  if (!await isAdmin()) return fail('Please sign in as the site administrator.', 401)
  const { resource } = await params
  if (!validResources.includes(resource)) return fail('Unknown content section.', 404)
  let body: any
  try { body = await request.json() } catch { return fail('The request body must be valid JSON.') }
  try {
    if (resource === 'pages') {
      if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('Page content must be an object.')
      const allowed = [...Object.keys(pageDefaults), 'home']
      for (const section of allowed) {
        const page = body[section]
        if (!page || typeof page !== 'object' || Array.isArray(page)) continue
        const content = Object.fromEntries(['eyebrow', 'title', 'intro', 'body', 'imageUrl', 'videoUrl'].map((key) => [key, cleanText(page[key], key === 'body' ? 6000 : 3000)]))
        await db.insert(siteContent).values({ id: randomUUID(), section, content, userId: 'site-admin', updatedAt: new Date() }).onDuplicateKeyUpdate({ set: { content, userId: 'site-admin', updatedAt: new Date() } })
      }
      revalidateSite()
      return NextResponse.json({ message: 'Page content saved.' })
    }
    if (resource === 'assistant') {
      const values = { id: 'default', botName: cleanText(body.botName, 80) || 'UNCON Guide', welcomeMessage: cleanText(body.welcomeMessage, 500), systemPrompt: cleanText(body.systemPrompt, 2000), enabled: body.enabled !== false, userId: 'site-admin', updatedAt: new Date() }
      await db.insert(chatSettings).values(values).onDuplicateKeyUpdate({ set: values })
      revalidateSite()
      return NextResponse.json({ message: 'Assistant settings saved.' })
    }
    if (resource === 'contacts') {
      if (!Array.isArray(body)) return fail('Inbox updates must be an array.')
      for (const item of body.slice(0, 200)) {
        if (!item?.id || !['new', 'read', 'replied', 'archived'].includes(item.status)) continue
        await db.update(contactSubmissions).set({ status: item.status }).where(eq(contactSubmissions.id, cleanText(item.id, 80)))
      }
      return NextResponse.json({ message: 'Inbox status updates saved.' })
    }
    if (!Array.isArray(body) || body.length > 200) return fail('Content must be a list of up to 200 records.')
    for (const item of body) {
      if (!item || typeof item !== 'object') continue
      const id = cleanText(item.id, 80) || randomUUID()
      const published = item.published !== false
      if (resource === 'communities') {
        const values = { id, slug: cleanText(item.slug, 120).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, ''), name: cleanText(item.name, 180), location: cleanText(item.location, 120), summary: cleanText(item.summary, 2000), imageUrl: cleanImage(item.imageUrl), projectSlugs: Array.isArray(item.projectSlugs) ? item.projectSlugs.slice(0, 30).map((value: unknown) => cleanText(value, 120)) : [], published, userId: 'site-admin', updatedAt: new Date() }
        if (!values.slug || !values.name || !values.location || !values.summary) return fail('Each community needs a name, slug, location and summary.')
        // MySQL upserts also fire on a duplicate slug, which would overwrite the other community. Check first.
        const [clash] = await db.select({ id: communities.id }).from(communities).where(and(eq(communities.slug, values.slug), ne(communities.id, id))).limit(1)
        if (clash) return fail('That slug is already in use. Choose a unique slug.')
        await db.insert(communities).values(values).onDuplicateKeyUpdate({ set: values })
      } else if (resource === 'gallery') {
        const values = { id, title: cleanText(item.title, 180), category: cleanText(item.category, 80), imageUrl: cleanImage(item.imageUrl), altText: cleanText(item.altText, 300), location: cleanText(item.location, 120), published, userId: 'site-admin' }
        if (!values.title || !values.category || !values.imageUrl || !values.altText) return fail('Each gallery image needs a title, category, HTTPS/local image URL and descriptive alt text.')
        await db.insert(galleryImages).values(values).onDuplicateKeyUpdate({ set: values })
      } else if (resource === 'team') {
        const values = { id, name: cleanText(item.name, 120), role: cleanText(item.role, 120), bio: cleanText(item.bio, 1200), imageUrl: cleanImage(item.imageUrl), sortOrder: Number.isFinite(Number(item.sortOrder)) ? Math.trunc(Number(item.sortOrder)) : 0, published, userId: 'site-admin' }
        if (!values.name || !values.role) return fail('Each profile needs a verified name and role.')
        await db.insert(teamMembers).values(values).onDuplicateKeyUpdate({ set: values })
      } else if (resource === 'knowledge') {
        const content = cleanText(item.content, 120_000)
        const title = cleanText(item.title, 180)
        if (!title || content.length < 100) return fail('Each knowledge source needs a title and at least 100 characters of text.')
        // Re-embed only when the text changed or embeddings are missing (the editor never sends embeddings back).
        const [existing] = await db.select({ content: knowledgeEntries.content, chunks: knowledgeEntries.chunks, embeddings: knowledgeEntries.embeddings }).from(knowledgeEntries).where(eq(knowledgeEntries.id, id)).limit(1)
        const reusable = existing && existing.content === content && existing.embeddings?.length === existing.chunks.length && existing.chunks.length > 0
        const chunks = reusable ? existing.chunks : splitIntoChunks(content)
        const embeddings = reusable ? existing.embeddings : await createEmbeddings(chunks)
        const values = { id, title, sourceType: cleanText(item.sourceType, 40) || 'text', sourceUrl: cleanText(item.sourceUrl, 2048), content, chunks, embeddings, enabled: item.enabled !== false, userId: 'site-admin', updatedAt: new Date() }
        await db.insert(knowledgeEntries).values(values).onDuplicateKeyUpdate({ set: values })
      }
    }
    revalidateSite()
    return NextResponse.json({ message: 'Changes saved.' })
  } catch (error) {
    const message = (error as { cause?: { code?: string } })?.cause?.code === 'ER_DUP_ENTRY' ? 'That slug is already in use. Choose a unique slug.' : 'Unable to save these changes. Check required fields and try again.'
    return fail(message, 400)
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ resource: string }> }) {
  if (!await isAdmin()) return fail('Please sign in as the site administrator.', 401)
  const { resource } = await params
  const id = new URL(request.url).searchParams.get('id') || ''
  if (!id || id.length > 80) return fail('A valid record ID is required.')
  try {
    if (resource === 'communities') await db.delete(communities).where(eq(communities.id, id))
    else if (resource === 'gallery') await db.delete(galleryImages).where(eq(galleryImages.id, id))
    else if (resource === 'team') await db.delete(teamMembers).where(eq(teamMembers.id, id))
    else if (resource === 'knowledge') await db.delete(knowledgeEntries).where(eq(knowledgeEntries.id, id))
    else return fail('Items in this section cannot be removed.', 405)
    revalidateSite()
    return NextResponse.json({ ok: true })
  } catch { return fail('Unable to remove this record.', 500) }
}

export async function POST(request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params
  if (resource !== 'knowledge') return fail('Unknown import resource.', 404)
  if (!await isAdmin()) return fail('Please sign in as the site administrator.', 401)
  const form = await request.formData()
  const title = cleanText(form.get('title'), 180)
  const file = form.get('file')
  const urlValue = cleanText(form.get('url'), 2048)
  let text = ''
  let sourceType = 'text'
  let sourceUrl = ''
  try {
    if (file instanceof File && file.size > 0) {
      if (file.size > 5_000_000) return fail('Files must be smaller than 5 MB.')
      const buffer = Buffer.from(await file.arrayBuffer())
      const lowerName = file.name.toLowerCase()
      if (lowerName.endsWith('.pdf') && (file.type === 'application/pdf' || !file.type)) {
        const { PDFParse } = await import('pdf-parse')
        const parser = new PDFParse({ data: buffer })
        try { text = (await parser.getText({ first: 120 })).text } finally { await parser.destroy() }
        sourceType = 'pdf'
      } else if (lowerName.endsWith('.docx')) {
        const mammoth = await import('mammoth')
        text = (await mammoth.extractRawText({ buffer })).value
        sourceType = 'docx'
      } else if (lowerName.endsWith('.txt') || file.type === 'text/plain') {
        text = buffer.toString('utf8')
        sourceType = 'text'
      } else return fail('Upload a .txt, .pdf or .docx file.')
    } else if (urlValue) {
      const url = new URL(urlValue)
      if (url.protocol !== 'https:' || url.username || url.password || url.port) return fail('Only public HTTPS pages on standard ports can be imported.')
      const { lookup } = await import('node:dns/promises')
      const addresses = await lookup(url.hostname, { all: true, verbatim: true })
      const privateAddress = isPrivateAddress
      if (!addresses.length || addresses.some((entry) => privateAddress(entry.address))) return fail('This URL is not publicly accessible.')
      const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'UNCONKnowledgeImporter/1.0' } })
      const type = response.headers.get('content-type') || ''
      const length = Number(response.headers.get('content-length') || 0)
      if (!response.ok || response.status >= 300 || (!type.includes('text/html') && !type.includes('text/plain')) || length > 2_000_000) return fail('The page could not be imported. Use an accessible public HTML page under 2 MB.')
      const html = await response.text()
      if (html.length > 2_000_000) return fail('The page is too large to import.')
      text = html.replace(/<(script|style|noscript|svg|iframe)[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim()
      sourceType = 'url'; sourceUrl = url.toString()
    } else return fail('Choose a document or enter a public HTTPS URL.')
    text = text.replace(/\s+/g, ' ').trim().slice(0, 120_000)
    if (!title || text.length < 100) return fail('The source needs a title and at least 100 characters of extractable text.')
    const chunks = splitIntoChunks(text)
    const embeddings = await createEmbeddings(chunks)
    await db.insert(knowledgeEntries).values({ id: randomUUID(), title, sourceType, sourceUrl, content: text, chunks, embeddings, enabled: true, userId: 'site-admin', updatedAt: new Date() })
    return NextResponse.json({ message: `Imported ${chunks.length} text passages. ${embeddings.length ? 'Gemini embeddings are ready for semantic search.' : 'Embeddings are not available (missing or failing Google AI key), so keyword search will be used. Re-save the entry later to retry.'}` }, { status: 201 })
  } catch { return fail('Unable to process this source. Try a smaller text-based file or public HTTPS page.', 400) }
}
