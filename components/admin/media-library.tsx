'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '@/lib/client-api'
import { uploadImage } from '@/lib/client-image'

type Item = { id: string; url: string; filename: string; size: number; alt: string }

export function MediaLibrary() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [total, setTotal] = useState(0)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const load = useCallback(async () => { try { const d = await api<{ items: Item[]; totalBytes: number }>(`/api/admin/media?q=${encodeURIComponent(q)}`); setItems(d.items); setTotal(d.totalBytes) } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Unable to load images.' }) } }, [q])
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t) }, [load, q])
  async function upload(files: FileList | null) {
    if (!files?.length) return
    setBusy(true); setNotice(null); let done = 0
    try { for (const file of Array.from(files)) { await uploadImage(file); done++ }; setNotice({ kind: 'ok', text: `${done} image${done === 1 ? '' : 's'} uploaded.` }) } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Upload failed.' }) }
    setBusy(false); if (input.current) input.current.value = ''; load()
  }
  async function remove(item: Item) {
    if (!window.confirm(`Delete ${item.filename}? Posts or projects that use it will show a missing image.`)) return
    try { await api(`/api/admin/media/${item.id}`, { method: 'DELETE' }); load() } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Unable to delete.' }) }
  }
  async function saveAlt(item: Item, alt: string) {
    if (alt === item.alt) return
    try { await api(`/api/admin/media/${item.id}`, { method: 'PATCH', body: JSON.stringify({ alt }) }); setItems((list) => list?.map((i) => i.id === item.id ? { ...i, alt } : i) ?? null) } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Unable to save.' }) }
  }
  const copy = (url: string) => navigator.clipboard?.writeText(location.origin + url).then(() => setNotice({ kind: 'ok', text: 'Image address copied.' }))
  return <div>
    <div className="adm-page-head"><div><h1>Media library</h1><p className="adm-hint">{items ? `${items.length} image${items.length === 1 ? '' : 's'} · ${(total / 1048576).toFixed(1)} MB used` : ' '}</p></div>
      <div className="adm-row"><button type="button" className="adm-btn adm-btn-primary" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Uploading…' : 'Upload images'}</button><input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => upload(e.target.files)} /></div></div>
    <div className="adm-filters"><input className="adm-input" type="search" placeholder="Search by file name…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search images" /></div>
    {notice && <p className={notice.kind === 'ok' ? 'adm-ok' : 'adm-error'} role="status">{notice.text}</p>}
    {items === null ? <p className="adm-hint">Loading…</p> : items.length === 0 ? <div className="adm-empty"><h2>{q ? 'No images match your search.' : 'No images yet.'}</h2></div> :
      <div className="adm-library">{items.map((item) => <figure key={item.id} className="adm-lib-card"><img src={item.url} alt={item.alt || item.filename} loading="lazy" />
        <figcaption><strong title={item.filename}>{item.filename}</strong><span className="adm-hint">{(item.size / 1024).toFixed(0)} KB</span>
          <input className="adm-input" defaultValue={item.alt} placeholder="Describe the image (alt text)" maxLength={300} onBlur={(e) => saveAlt(item, e.target.value.trim())} aria-label={`Alt text for ${item.filename}`} />
          <div className="adm-row"><button type="button" className="adm-btn" onClick={() => copy(item.url)}>Copy address</button><button type="button" className="adm-btn adm-btn-ghost adm-danger-text" onClick={() => remove(item)}>Delete</button></div></figcaption></figure>)}</div>}
  </div>
}
