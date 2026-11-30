'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ImageField } from '@/components/admin/image-field'
import { MediaPicker } from '@/components/admin/media-picker'
import { api } from '@/lib/client-api'
import { slugify } from '@/lib/slug'
import type { ProjectForm } from '@/lib/admin-forms'

export function ProjectEditor({ initial }: { initial: ProjectForm }) {
  const router = useRouter()
  const [form, setForm] = useState(initial)
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id))
  const [pickGallery, setPickGallery] = useState(false)
  const [posts, setPosts] = useState<Array<{ slug: string; title: string }>>([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const dirty = useRef(false)
  const set = <K extends keyof ProjectForm>(key: K, value: ProjectForm[K]) => { dirty.current = true; setForm((f) => ({ ...f, [key]: value })) }
  useEffect(() => { api<{ posts: Array<{ slug: string; title: string }> }>('/api/admin/posts?status=published').then((d) => setPosts(d.posts)).catch(() => {}) }, [])
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault() }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h) }, [])
  const slug = slugTouched ? form.slug : slugify(form.title)

  async function save(published: boolean) {
    setBusy(true); setNotice(null)
    try {
      const body = { ...form, slug, published }
      const saved = await api<{ id: string; slug: string }>(form.id ? `/api/admin/projects/${form.id}` : '/api/admin/projects', { method: form.id ? 'PUT' : 'POST', body: JSON.stringify(body) })
      dirty.current = false; setSlugTouched(true)
      setForm((f) => ({ ...f, id: saved.id, slug: saved.slug, published }))
      setNotice({ kind: 'ok', text: published ? 'Published. The project is now live.' : 'Saved as draft.' })
      if (!form.id) router.replace(`/admin/projects/${saved.id}`)
      router.refresh()
    } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Unable to save.' }) } finally { setBusy(false) }
  }
  async function remove() {
    if (!form.id || !window.confirm('Delete this project permanently? This cannot be undone.')) return
    setBusy(true)
    try { await api(`/api/admin/projects/${form.id}`, { method: 'DELETE' }); dirty.current = false; router.push('/admin/projects'); router.refresh() } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Unable to delete.' }); setBusy(false) }
  }
  const toggleRelated = (s: string) => set('relatedPosts', form.relatedPosts.includes(s) ? form.relatedPosts.filter((x) => x !== s) : [...form.relatedPosts, s])

  return <div className="adm-editor">
    <div className="adm-page-head">
      <div><Link href="/admin/projects" className="adm-back">← All projects</Link><h1>{form.id ? 'Edit project' : 'Create new project'}</h1></div>
      <div className="adm-row">
        <span className={`adm-badge ${form.published ? 'is-live' : ''}`}>{form.published ? 'Published' : 'Draft'}</span>
        <button type="button" className="adm-btn" disabled={busy || !form.title.trim()} onClick={() => save(false)}>{form.published ? 'Unpublish (save as draft)' : 'Save draft'}</button>
        <button type="button" className="adm-btn adm-btn-primary" disabled={busy || !form.title.trim()} onClick={() => save(true)}>{form.published ? 'Update' : 'Publish'}</button>
      </div>
    </div>
    {notice && <p className={notice.kind === 'ok' ? 'adm-ok' : 'adm-error'} role="status">{notice.text} {notice.kind === 'ok' && form.published && form.slug && <Link href={`/projects/${form.slug}`} target="_blank">View project ↗</Link>}</p>}
    <div className="adm-editor-grid">
      <div className="adm-main">
        <label className="adm-field"><span className="adm-label">Project title</span><input className="adm-input adm-title-input" value={form.title} maxLength={180} placeholder="e.g. Solid Waste Management Initiative" onChange={(e) => set('title', e.target.value)} /></label>
        <label className="adm-field"><span className="adm-label">Web address</span><span className="adm-slug"><span>/projects/</span><input className="adm-input" value={slug} maxLength={90} onChange={(e) => { setSlugTouched(true); set('slug', slugify(e.target.value)) }} aria-label="Project slug" /></span></label>
        <label className="adm-field"><span className="adm-label">Description</span><textarea className="adm-input" rows={9} maxLength={8000} value={form.description} placeholder="Describe the project. Leave a blank line between paragraphs." onChange={(e) => set('description', e.target.value)} /></label>
        <label className="adm-field"><span className="adm-label">Objectives</span><textarea className="adm-input" rows={5} value={form.objectives} placeholder={'One objective per line'} onChange={(e) => set('objectives', e.target.value)} /></label>
        <label className="adm-field"><span className="adm-label">Activities</span><textarea className="adm-input" rows={5} value={form.activities} placeholder={'One activity per line'} onChange={(e) => set('activities', e.target.value)} /></label>
        <div className="adm-field"><span className="adm-label">Gallery images</span>
          <div className="adm-gallery-edit">{form.gallery.map((url, i) => <div key={url + i} className="adm-gallery-item"><img src={url} alt="" loading="lazy" /><button type="button" aria-label="Remove image" onClick={() => set('gallery', form.gallery.filter((_, n) => n !== i))}>×</button></div>)}
            <button type="button" className="adm-gallery-add" onClick={() => setPickGallery(true)}>+ Add image</button></div>
          {pickGallery && <MediaPicker onClose={() => setPickGallery(false)} onPick={(url) => { set('gallery', [...form.gallery, url]); setPickGallery(false) }} />}
        </div>
      </div>
      <aside className="adm-side">
        <div className="adm-field"><span className="adm-label">Status</span><div className="adm-seg" role="group" aria-label="Project status">{(['ongoing', 'completed'] as const).map((s) => <button key={s} type="button" className={form.status === s ? 'is-on' : ''} onClick={() => set('status', s)}>{s === 'ongoing' ? 'Ongoing' : 'Completed'}</button>)}</div></div>
        <ImageField label="Featured image" value={form.imageUrl} onChange={(url) => set('imageUrl', url)} />
        <label className="adm-field"><span className="adm-label">Location</span><input className="adm-input" value={form.location} maxLength={120} placeholder="e.g. Baglung, Nepal" onChange={(e) => set('location', e.target.value)} /></label>
        <label className="adm-field"><span className="adm-label">Duration</span><input className="adm-input" value={form.duration} maxLength={80} placeholder="e.g. 9 months" onChange={(e) => set('duration', e.target.value)} /></label>
        <div className="adm-field"><span className="adm-label">Related blog posts</span>
          {posts.length === 0 ? <span className="adm-hint">Published blog posts will appear here.</span> : <div className="adm-checks">{posts.map((p) => <label key={p.slug}><input type="checkbox" checked={form.relatedPosts.includes(p.slug)} onChange={() => toggleRelated(p.slug)} /> {p.title}</label>)}</div>}</div>
        {form.id && <button type="button" className="adm-btn adm-btn-danger" disabled={busy} onClick={remove}>Delete project</button>}
      </aside>
    </div>
  </div>
}
