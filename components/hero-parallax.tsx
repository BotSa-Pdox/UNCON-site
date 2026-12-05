'use client'

import { useEffect } from 'react'

/** Moves the hero artwork in layers as the pointer moves (desktop only). Renders nothing. */
export function HeroParallax() {
  useEffect(() => {
    const hero = document.querySelector<HTMLElement>('.hero-split')
    const art = hero?.querySelector<HTMLElement>('.hero-art')
    if (!hero || !art || window.matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)').matches) return
    let raf = 0
    const set = (x: number, y: number) => { art.style.setProperty('--mx', x.toFixed(3)); art.style.setProperty('--my', y.toFixed(3)) }
    const move = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect()
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5))
    }
    const leave = () => set(0, 0)
    hero.addEventListener('pointermove', move)
    hero.addEventListener('pointerleave', leave)
    return () => { hero.removeEventListener('pointermove', move); hero.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf) }
  }, [])
  return null
}
