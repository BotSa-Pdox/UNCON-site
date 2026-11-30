'use client'

import { useCallback, useEffect, useState } from 'react'
import { ImageField } from '@/components/admin/image-field'
import { api } from '@/lib/client-api'
import { slugify } from '@/lib/slug'
import type { RecordsConfig } from '@/lib/records-config'

type Rec = Record<string, unknown> & { id?: string; published?: boolean }

export function RecordsManager({ config }: { config: RecordsConfig }) {
  const [rows, setRows] = useState<Rec[] | null>(null)
  const [editing, setEditing] = useState<Rec | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const load = useCallback(async () => { try { setRows(await api<Rec[]>(`/api/admin/${config.resource}`)) } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Unable to load.' }) } }, [config.resource])
  useEffect(() => { load() }, [load])

  async function save(published: boolean) {
    if (!editing) return
    setBusy(true); setNotice(null)
    try {
      const record: Rec = { ...editing, published }
      if (config.slugFrom && !record.slug) record.slug = slugify(String(record[config.slugFrom] || ''))
      await api(`/api/admin/${config.resource}`, { method: 'PUT', body: JSON.stringify([record]) })
      setEditing(null); setNotice({ kind: 'ok', text: published ? 'Saved and published.' : 'Saved as draft.' }); await load()
    } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Unable to save.' }) } finally { setBusy(false) }
  }
  async function remove(row: Rec) {
    if (!row.id || !window.confirm(`Delete “${String(row[config.titleKey])}” permanently?`)) return
    try { await api(`/api/admin/${config.resource}?id=${encodeURIComponent(row.id)}`, { method: 'DELETE' }); setNotice({ kind: 'ok', text: 'Deleted.' }); await load() } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Unable to delete.' }) }
  }
  const setField = (key: string, value: unknown) => setEditing((r) => (r ? { ...r, [key]: value } : r))

  if (editing) return <div className="adm-editor">
    <div className="adm-page-head"><div><button type="button" className="adm-back adm-link-btn" onClick={() => { setEditing(null); setNotice(null) }}>← Back to list</button><h1>{editing.id ? 'Edit' : 'Add'} {config.addLabel.toLowerCase()}</h1></div>
      <div className="adm-row"><span className={`adm-badge ${editing.published ? 'is-live' : ''}`}>{editing.published ? 'Published' : 'Draft'}</span>
        <button type="button" className="adm-btn" disabled={busy} onClick={() => save(false)}>Save draft</button><button type="button" className="adm-btn adm-btn-primary" disabled={busy} onClick={() => save(true)}>Publish</button></div></div>
    {notice && <p className={notice.kind === 'ok' ? 'adm-ok' : 'adm-error'} role="status">{notice.text}</p>}
    <div className="adm-form-narrow">{config.fields.map((f) => f.type === 'image' ? <ImageField key={f.key} label={f.label} value={String(editing[f.key] || '')} onChange={(url) => setField(f.key, url)} hint={f.hint} /> :
      <label className="adm-field" key={f.key}><span className="adm-label">{f.label}{f.required ? ' *' : ''}</span>
        {f.type === 'textarea' ? <textarea className="adm-input" rows={5} value={String(editing[f.key] ?? '')} placeholder={f.placeholder} onChange={(e) => setField(f.key, e.target.value)} /> :
          <input className="adm-input" type={f.type === 'number' ? 'number' : 'text'} value={String(editing[f.key] ?? '')} placeholder={f.placeholder} onChange={(e) => setField(f.key, f.type === 'number' ? Number(e.target.value) : e.target.value)} />}
        {f.hint && <span className="adm-hint">{f.hint}</span>}</label>)}</div>
  </div>

  return <div>
    <div className="adm-page-head"><div><h1>{config.title}</h1><p className="adm-hint">{config.intro}</p></div><button type="button" className="adm-btn adm-btn-primary" onClick={() => { setEditing({ ...config.blank }); setNotice(null) }}>+ {config.addLabel}</button></div>
    {notice && <p className={notice.kind === 'ok' ? 'adm-ok' : 'adm-error'} role="status">{notice.text}</p>}
    {rows === null ? <p className="adm-hint">Loading…</p> : rows.length === 0 ? <div className="adm-empty"><h2>Nothing here yet.</h2><button type="button" className="adm-btn adm-btn-primary" onClick={() => setEditing({ ...config.blank })}>{config.addLabel}</button></div> :
      <ul className="adm-list">{rows.map((row) => <li key={String(row.id)} className="adm-list-row">
        {config.imageKey && row[config.imageKey] ? <img className="adm-thumb" src={String(row[config.imageKey])} alt="" loading="lazy" /> : <span className="adm-thumb adm-thumb-empty" aria-hidden="true" />}
        <div className="adm-list-main"><button type="button" className="adm-list-title adm-link-btn" onClick={() => setEditing(row)}>{String(row[config.titleKey] || 'Untitled')}</button>{config.subtitleKey && <span className="adm-hint">{String(row[config.subtitleKey] || '')}</span>}</div>
        <span className={`adm-badge ${row.published ? 'is-live' : ''}`}>{row.published ? 'Published' : 'Draft'}</span>
        <div className="adm-row"><button type="button" className="adm-btn" onClick={() => setEditing(row)}>Edit</button><button type="button" className="adm-btn adm-btn-ghost adm-danger-text" onClick={() => remove(row)}>Delete</button></div></li>)}</ul>}
  </div>
}

