'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

/** Phone menu: closes after a link is tapped, on Escape, and when tapping outside it. */
export function MobileNav({ links }: { links: Array<{ href: string; label: string }> }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const onTap = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey); document.addEventListener('pointerdown', onTap)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onTap) }
  }, [open])
  return <div className="mobile-nav" ref={box}>
    <button type="button" className={`menu-toggle${open ? ' is-open' : ''}`} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}><span /><span /><span /></button>
    {open && <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile navigation">{links.map((l) => <Link key={l.href + l.label} href={l.href} aria-current={pathname === l.href ? 'page' : undefined}>{l.label}</Link>)}</nav>}
  </div>
}
