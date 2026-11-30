'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '@/lib/client-api'
import { uploadImage } from '@/lib/client-image'

type Item = { id: string; url: string; filename: string; alt: string }

/** Modal that lets the admin upload a new image or pick one already in the media library. */
export function MediaPicker({ onPick, onClose }: { onPick: (url: string, alt: string) => void; onClose: () => void }) {
  const [items, setItems] = useState<Item[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const load = useCallback(() => api<{ items: Item[] }>('/api/admin/media').then((d) => setItems(d.items)).catch((e) => setError(e.message)), [])
  useEffect(() => { load() }, [load])
  async function upload(files: FileList | null) {
    if (!files?.length) return
    setBusy(true); setError('')
    try { const done = await uploadImage(files[0]); onPick(done.url, ''); return } catch (e) { setError(e instanceof Error ? e.message : 'Upload failed.') } finally { setBusy(false) }
  }
  return <div className="adm-modal" role="dialog" aria-modal="true" aria-label="Choose an image" onClick={(e) => e.target === e.currentTarget && onClose()}>
    <div className="adm-modal-card">
      <div className="adm-modal-head"><h2>Choose an image</h2><button type="button" className="adm-btn" onClick={onClose}>Close</button></div>
      <div className="adm-upload-row">
        <button type="button" className="adm-btn adm-btn-primary" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Uploading…' : 'Upload new image'}</button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => upload(e.target.files)} />
        <span className="adm-hint">JPG, PNG, WebP or GIF. Large photos are resized automatically.</span>
      </div>
      {error && <p className="adm-error" role="alert">{error}</p>}
      {items === null ? <p className="adm-hint">Loading images…</p> : items.length === 0 ? <p className="adm-hint">No images yet. Upload your first one above.</p> :
        <div className="adm-media-grid">{items.map((item) => <button type="button" key={item.id} className="adm-media-tile" onClick={() => onPick(item.url, item.alt)} title={item.filename}><img src={item.url} alt={item.alt || item.filename} loading="lazy" /><span>{item.filename}</span></button>)}</div>}
    </div>
  </div>
}
