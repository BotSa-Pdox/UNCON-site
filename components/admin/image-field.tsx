'use client'

import { useState } from 'react'
import { MediaPicker } from '@/components/admin/media-picker'

export function ImageField({ label, value, onChange, hint }: { label: string; value: string; onChange: (url: string) => void; hint?: string }) {
  const [open, setOpen] = useState(false)
  return <div className="adm-field">
    <span className="adm-label">{label}</span>
    {value ? <div className="adm-image-preview"><img src={value} alt="" /></div> : <div className="adm-image-empty">No image selected</div>}
    <div className="adm-row">
      <button type="button" className="adm-btn" onClick={() => setOpen(true)}>{value ? 'Change image' : 'Add image'}</button>
      {value && <button type="button" className="adm-btn adm-btn-ghost" onClick={() => onChange('')}>Remove</button>}
    </div>
    {hint && <span className="adm-hint">{hint}</span>}
    {open && <MediaPicker onClose={() => setOpen(false)} onPick={(url) => { onChange(url); setOpen(false) }} />}
  </div>
}
