'use client'

import { useEffect, useRef } from 'react'

/**
 * Faint UNCON mark behind the hero text. A pointer on the hero does two quiet things:
 * the logo leans a few pixels toward it, and a soft spotlight reveals the mark at full strength.
 * Touch devices and reduced-motion users just get the still, faint mark.
 */
export function HeroLogo() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    const host = el?.closest<HTMLElement>('.hero')
    if (!el || !host) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // target (t) and eased (c) pointer: mx/my in px inside the logo box, px/py in -1..1 across the hero
    const t = { mx: 0, my: 0, px: 0, py: 0 }
    const c = { ...t }
    let raf = 0

    const tick = () => {
      let moving = false
      for (const k of Object.keys(t) as (keyof typeof t)[]) {
        const d = t[k] - c[k]
        if (Math.abs(d) > 0.001) { c[k] += d * 0.12; moving = true } else c[k] = t[k]
      }
      el.style.setProperty('--mx', `${c.mx.toFixed(1)}px`)
      el.style.setProperty('--my', `${c.my.toFixed(1)}px`)
      el.style.setProperty('--px', c.px.toFixed(3))
      el.style.setProperty('--py', c.py.toFixed(3))
      raf = moving ? requestAnimationFrame(tick) : 0
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick) }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const h = host.getBoundingClientRect()
      const l = el.getBoundingClientRect()
      const first = el.dataset.live !== '1'
      t.mx = e.clientX - l.left; t.my = e.clientY - l.top
      t.px = ((e.clientX - h.left) / h.width) * 2 - 1
      t.py = ((e.clientY - h.top) / h.height) * 2 - 1
      if (first) { c.mx = t.mx; c.my = t.my } // spotlight appears under the cursor, not sliding in from a corner
      el.dataset.live = '1'
      kick()
    }
    const onLeave = () => { el.dataset.live = '0'; t.px = 0; t.py = 0; kick() }

    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', onLeave)
    return () => {
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(raf)
    }
  }, [])

  return <div ref={ref} className="hero-logo" aria-hidden="true" />
}
