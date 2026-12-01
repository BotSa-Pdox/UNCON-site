'use client'

import { useEffect, useRef } from 'react'

/** Fades and lifts its children into view once, when scrolled into the viewport. Content stays visible without JavaScript. */
export function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (typeof IntersectionObserver === 'undefined') { node.classList.add('in'); return }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target) }
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return <div ref={ref} className={`reveal ${className}`.trim()} style={delay ? ({ '--reveal-delay': `${delay}ms` } as React.CSSProperties) : undefined}>{children}</div>
}
