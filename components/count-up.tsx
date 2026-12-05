'use client'

import { useEffect, useRef } from 'react'

/** Counts up from 0 when scrolled into view. Shows the final value without JavaScript or with reduced motion. */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const node = ref.current
    const m = value.match(/^(\D*)([\d,]+)(.*)$/)
    if (!node || !m || window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') return
    const [, pre, num, post] = m
    const target = parseInt(num.replace(/,/g, ''), 10)
    const show = (n: number) => { node.textContent = `${pre}${Math.round(n).toLocaleString('en-US')}${post}` }
    show(0)
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const tick = (t: number) => { const k = Math.min((t - t0) / 1600, 1); show(target * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(tick) }
      raf = requestAnimationFrame(tick)
    }, { threshold: 0.4 })
    io.observe(node)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [value])
  return <span ref={ref}>{value}</span>
}
