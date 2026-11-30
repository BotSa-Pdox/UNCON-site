'use client'

import { useState } from 'react'

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false)
  const u = encodeURIComponent(url), t = encodeURIComponent(title)
  const links = [['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`], ['X', `https://twitter.com/intent/tweet?url=${u}&text=${t}`], ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`], ['WhatsApp', `https://wa.me/?text=${t}%20${u}`]]
  return <div className="share"><strong>Share this post</strong>
    {links.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${name}`}>{name}</a>)}
    <button type="button" onClick={() => navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })}>{copied ? 'Link copied ✓' : 'Copy link'}</button></div>
}
