'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import { pageDefaults } from '@/lib/page-content'

const resources = [
  ['pages', 'Site pages'], ['projects', 'Initiatives'], ['communities', 'Communities'], ['gallery', 'Gallery'],
  ['team', 'Our people'], ['knowledge', 'Knowledge base'], ['contacts', 'Inbox'], ['assistant', 'Chat settings'],
] as const
const blankRecord: Record<string, object> = {
  projects: { title: 'New initiative', slug: 'new-initiative', excerpt: '', description: '', category: 'Community', status: 'active', location: 'Nepal', imageUrl: '', impact: [], published: false },
  communities: { name: 'New community', slug: 'new-community', location: '', summary: '', imageUrl: '', projectSlugs: [], published: false },
  gallery: { title: '', category: 'Community', imageUrl: '', altText: '', location: '', published: false },
  team: { name: '', role: '', bio: '', imageUrl: '', sortOrder: 0, published: false },
  knowledge: { title: '', sourceType: 'text', sourceUrl: '', content: '', enabled: true },
}

export function AdminConsole({ email }: { email: string }) {
  const router = useRouter()
  const [active, setActive] = useState<string>('pages')
  const [editor, setEditor] = useState(() => JSON.stringify(pageDefaults, null, 2))
  const [status, setStatus] = useState('Select a section and save changes when ready.')
  const [busy, setBusy] = useState(false)
  const [deleteId, setDeleteId] = useState('')
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importTitle, setImportTitle] = useState('')
  const [importUrl, setImportUrl] = useState('')
  async function load(resource = active) {
    setBusy(true); setStatus('Loading…')
    try {
      const response = await fetch(`/api/admin/${resource}`, { cache: 'no-store' })
      if (!response.ok) throw new Error('Unable to load this section.')
      const payload = await response.json()
      setEditor(JSON.stringify(payload, null, 2)); setStatus('Loaded. You can edit the JSON, then save it.')
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Unable to load this section.') }
    finally { setBusy(false) }
  }
  async function save() {
    setBusy(true); setStatus('Saving…')
    try {
      const parsed = JSON.parse(editor)
      const response = await fetch(`/api/admin/${active}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(parsed) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Unable to save changes.')
      setStatus(payload.message || 'Changes saved.')
      await load(active)
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Please check the JSON and try again.') }
    finally { setBusy(false) }
  }
  function addRecord() {
    try {
      const parsed = JSON.parse(editor)
      const list = Array.isArray(parsed) ? parsed : []
      list.unshift(blankRecord[active] || {})
      setEditor(JSON.stringify(list, null, 2)); setStatus('Blank draft added. Edit its fields before saving.')
    } catch { setStatus('Load a valid list before adding a draft.') }
  }
  async function removeRecord() {
    if (!deleteId.trim()) { setStatus('Enter the record ID you want to remove.'); return }
    setBusy(true)
    try {
      const response = await fetch(`/api/admin/${active}?id=${encodeURIComponent(deleteId.trim())}`, { method: 'DELETE' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Unable to delete this item.')
      setStatus('Item removed.'); setDeleteId(''); await load(active)
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Unable to remove the item.') }
    finally { setBusy(false) }
  }
  async function importKnowledge() {
    if (!importFile && !importUrl.trim()) { setStatus('Choose a document or enter a public URL to import.'); return }
    const form = new FormData()
    form.set('title', importTitle.trim() || importFile?.name || importUrl.trim())
    if (importFile) form.set('file', importFile)
    if (importUrl.trim()) form.set('url', importUrl.trim())
    setBusy(true); setStatus('Extracting text and preparing reference embeddings…')
    try {
      const response = await fetch('/api/admin/knowledge', { method: 'POST', body: form })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Import failed.')
      setStatus(data.message); setImportFile(null); setImportUrl(''); setImportTitle(''); await load('knowledge')
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Import failed.') }
    finally { setBusy(false) }
  }
  async function signOut() { await authClient.signOut(); router.push('/admin/login'); router.refresh() }
  return <main className="admin-page"><header className="admin-topbar"><div><Link className="brand" href="/"><span className="brand-mark">u.</span><span className="brand-word">uncon<span className="brand-period">.</span></span></Link><span>Website dashboard</span></div><div><span>{email}</span><button className="admin-button secondary" onClick={signOut}>Sign out</button></div></header><div className="admin-main"><p className="eyebrow"><span className="eyebrow-dot" /> Private workspace</p><h1>Good to have you here.</h1><p>Update the site, manage visitor enquiries, and keep the chatbot grounded in approved information.</p>
    <nav className="admin-tabs" aria-label="Dashboard sections">{resources.map(([key, label]) => <button type="button" key={key} aria-pressed={active === key} onClick={() => { setActive(key); setDeleteId(''); setStatus('Section selected. Load its current data to begin.'); }}>{label}</button>)}</nav>
    <section className="admin-panel"><h2>{resources.find(([key]) => key === active)?.[1]}</h2><p>Edit records as JSON. Published website content must be reviewed and fact-checked before making it live.</p>
      {active === 'knowledge' && <div className="admin-import"><p className="admin-help">Import a .txt, .pdf, or .docx file, or enter a public https:// page. Text is extracted and stored in Neon; files themselves are not retained.</p><div className="admin-control-row"><label className="sr-only" htmlFor="knowledge-title">Knowledge item title</label><input id="knowledge-title" className="admin-input" value={importTitle} onChange={(event) => setImportTitle(event.target.value)} placeholder="Source title" /><label className="sr-only" htmlFor="knowledge-file">Choose a knowledge file</label><input id="knowledge-file" type="file" accept=".txt,.pdf,.docx,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => setImportFile(event.target.files?.[0] || null)} /></div><div className="admin-control-row" style={{ marginTop: 9 }}><label className="sr-only" htmlFor="knowledge-url">Public HTTPS URL to import</label><input id="knowledge-url" className="admin-input" type="url" value={importUrl} onChange={(event) => setImportUrl(event.target.value)} placeholder="https://example.org/about" /><button className="admin-button secondary" disabled={busy} onClick={importKnowledge}>Import source</button></div></div>}
      <label className="sr-only" htmlFor="admin-editor">Edit {resources.find(([key]) => key === active)?.[1]} data as JSON</label><textarea id="admin-editor" className="admin-editor" spellCheck={false} value={editor} onChange={(event) => setEditor(event.target.value)} />
      <div className="admin-control-row"><button type="button" className="admin-button" onClick={save} disabled={busy}>Save changes</button><button type="button" className="admin-button secondary" onClick={() => load()} disabled={busy}>Reload</button>{['projects','communities','gallery','team','knowledge'].includes(active) && <><button type="button" className="admin-button secondary" onClick={addRecord}>Add draft</button><input className="admin-input" value={deleteId} onChange={(event) => setDeleteId(event.target.value)} placeholder="Record ID to remove" aria-label="Record ID to remove" /><button type="button" className="admin-button secondary" onClick={removeRecord} disabled={busy}>Remove record</button></>}</div><p className="admin-status" role="status" aria-live="polite">{status}</p>
      {active === 'pages' && <p className="admin-help">Use the page keys about, initiatives, communities, gallery, team, contact, and home. Each page supports eyebrow, title, intro, body, imageUrl, and videoUrl. Video embeds are limited to YouTube and Vimeo.</p>}
      {active === 'knowledge' && <p className="admin-help">Each source is divided into overlapping text chunks and embedded with Gemini for semantic retrieval. Enable or disable entries in the JSON before saving.</p>}
    </section>
  </div></main>
}
