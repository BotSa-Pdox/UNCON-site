'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ImageField } from '@/components/admin/image-field'
import { RichEditor } from '@/components/admin/rich-editor'
import { api } from '@/lib/client-api'
import { slugify } from '@/lib/slug'
import { toLocalInput, type PostForm } from '@/lib/admin-forms'

export function PostEditor({ initial, categories }: { initial: PostForm; categories: string[] }) {
  const router = useRouter()
  const [form, setForm] = useState<PostForm>(initial)
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id))
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const dirty = useRef(false)
  const set = <K extends keyof PostForm>(key: K, value: PostForm[K]) => { dirty.current = true; setForm((f) => ({ ...f, [key]: value })) }
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault() }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h) }, [])
  const slug = slugTouched ? form.slug : slugify(form.title)
  const live = form.status === 'published'

  async function save(status: 'draft' | 'published') {
    setBusy(true); setNotice(null)
    try {
      const body = { ...form, slug, status, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean), publishedAt: form.publishedAt ? new Date(form.publishedAt).toISOString() : null }
      const saved = form.id ? await api<{ id: string; slug: string; publishedAt: string | null }>(`/api/admin/posts/${form.id}`, { method: 'PUT', body: JSON.stringify(body) }) : await api<{ id: string; slug: string; publishedAt: string | null }>('/api/admin/posts', { method: 'POST', body: JSON.stringify(body) })
      dirty.current = false
      setForm((f) => ({ ...f, id: saved.id, slug: saved.slug, status, publishedAt: toLocalInput(saved.publishedAt) })); setSlugTouched(true)
      setNotice({ kind: 'ok', text: status === 'published' ? 'Published. Your post is now live.' : 'Saved as draft.' })
      if (!form.id) router.replace(`/admin/posts/${saved.id}`)
      router.refresh()
    } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Unable to save.' }) } finally { setBusy(false) }
  }
  async function remove() {
    if (!form.id || !window.confirm('Delete this post permanently? This cannot be undone.')) return
    setBusy(true)
    try { await api(`/api/admin/posts/${form.id}`, { method: 'DELETE' }); dirty.current = false; router.push('/admin/posts'); router.refresh() } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Unable to delete.' }); setBusy(false) }
  }
  const previewDate = useMemo(() => new Date(form.publishedAt || Date.now()).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), [form.publishedAt])

  return <div className="adm-editor">
    <div className="adm-page-head">
      <div><Link href="/admin/posts" className="adm-back">← All blog posts</Link><h1>{form.id ? 'Edit blog post' : 'Create new blog'}</h1></div>
      <div className="adm-row">
        <span className={`adm-badge ${live ? 'is-live' : ''}`}>{live ? 'Published' : 'Draft'}</span>
        <button type="button" className="adm-btn" onClick={() => setPreview((p) => !p)}>{preview ? 'Back to editing' : 'Preview'}</button>
        <button type="button" className="adm-btn" disabled={busy || !form.title.trim()} onClick={() => save('draft')}>{live ? 'Unpublish (save as draft)' : 'Save draft'}</button>
        <button type="button" className="adm-btn adm-btn-primary" disabled={busy || !form.title.trim()} onClick={() => save('published')}>{live ? 'Update' : 'Publish'}</button>
      </div>
    </div>
    {notice && <p className={notice.kind === 'ok' ? 'adm-ok' : 'adm-error'} role="status">{notice.text} {notice.kind === 'ok' && live && form.slug && <Link href={`/blog/${form.slug}`} target="_blank">View post ↗</Link>}</p>}
    {preview ? <article className="adm-preview article-body-wrap">
      <p className="adm-hint">Preview: this is how the post will look to visitors.</p>
      <p className="eyebrow">{form.category}</p><h1 className="article-title">{form.title || 'Untitled post'}</h1>
      <p className="article-meta">{form.author} · {previewDate}</p>
      {form.featuredImage && <img className="article-hero" src={form.featuredImage} alt="" />}
      <div className="prose" dangerouslySetInnerHTML={{ __html: form.content || '<p><em>Nothing written yet.</em></p>' }} />
    </article> : <div className="adm-editor-grid">
      <div className="adm-main">
        <label className="adm-field"><span className="adm-label">Title</span><input className="adm-input adm-title-input" value={form.title} maxLength={180} placeholder="Give your post a clear title" onChange={(e) => set('title', e.target.value)} /></label>
        <label className="adm-field"><span className="adm-label">Web address</span><span className="adm-slug"><span>/blog/</span><input className="adm-input" value={slug} maxLength={90} onChange={(e) => { setSlugTouched(true); set('slug', slugify(e.target.value)) }} aria-label="Post slug" /></span><span className="adm-hint">Created from the title automatically. You can edit it.</span></label>
        <div className="adm-field"><span className="adm-label">Content</span><RichEditor value={form.content} onChange={(html) => set('content', html)} /></div>
      </div>
      <aside className="adm-side">
        <ImageField label="Featured image" value={form.featuredImage} onChange={(url) => set('featuredImage', url)} hint="Shown at the top of the post and in listings." />
        <label className="adm-field"><span className="adm-label">Author</span><input className="adm-input" value={form.author} maxLength={80} onChange={(e) => set('author', e.target.value)} /></label>
        <label className="adm-field"><span className="adm-label">Category</span><input className="adm-input" list="post-categories" value={form.category} maxLength={60} onChange={(e) => set('category', e.target.value)} /><datalist id="post-categories">{Array.from(new Set(['Latest', 'Events', 'Stories', 'Archive', ...categories])).map((c) => <option key={c} value={c} />)}</datalist></label>
        <label className="adm-field"><span className="adm-label">Tags</span><input className="adm-input" value={form.tags} placeholder="health, youth, education" onChange={(e) => set('tags', e.target.value)} /><span className="adm-hint">Separate tags with commas.</span></label>
        <label className="adm-field"><span className="adm-label">Publication date</span><input className="adm-input" type="datetime-local" value={form.publishedAt} onChange={(e) => set('publishedAt', e.target.value)} /><span className="adm-hint">Leave empty to use the moment you publish. A future date schedules the post.</span></label>
        <label className="adm-field"><span className="adm-label">Short summary (optional)</span><textarea className="adm-input" rows={3} maxLength={300} value={form.excerpt} placeholder="Written automatically from the content if left empty" onChange={(e) => set('excerpt', e.target.value)} /></label>
        {form.id && <button type="button" className="adm-btn adm-btn-danger" disabled={busy} onClick={remove}>Delete post</button>}
      </aside>
    </div>}
  </div>
}
