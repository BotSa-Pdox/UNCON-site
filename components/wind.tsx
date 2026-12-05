/** Soft wind streaks (and optional drifting petals) behind page content. Pure CSS/SVG, decorative only. */
const streaks = [
  { top: 14, scale: 1.1, delay: 0, dur: 16 }, { top: 32, scale: .7, delay: 5, dur: 20 }, { top: 52, scale: 1.3, delay: 9, dur: 18 },
  { top: 70, scale: .8, delay: 2, dur: 22 }, { top: 86, scale: 1, delay: 12, dur: 17 },
]
const petals = Array.from({ length: 14 }, (_, i) => ({ top: (i * 37) % 90 + 4, size: 6 + (i * 5) % 9, delay: -((i * 3.1) % 24), dur: 20 + (i * 7) % 14, leaf: i % 3 !== 0 }))

export function Wind({ variant = 'navy', particles = false }: { variant?: 'navy' | 'gold' | 'light'; particles?: boolean }) {
  return <div className={`wind wind-${variant}`} aria-hidden="true">
    {streaks.map((s, i) => <svg key={i} className="wind-streak" viewBox="0 0 160 48" fill="none" style={{ top: `${s.top}%`, width: `${160 * s.scale}px`, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }}>
      <path className="wind-line" pathLength="1" d="M0 26H78C104 26 122 8 142 14C160 20 150 40 130 35C117 32 120 20 132 22" style={{ animationDelay: `${s.delay}s`, animationDuration: `${s.dur / 4}s` }} />
      <path className="wind-line wind-line-b" pathLength="1" d="M20 38H86C100 38 108 44 118 42" style={{ animationDelay: `${s.delay + .6}s`, animationDuration: `${s.dur / 4}s` }} />
    </svg>)}
    {particles && petals.map((p, i) => <span key={i} className={`petal${p.leaf ? ' petal-leaf' : ''}`} style={{ top: `${p.top}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }} />)}
  </div>
}
