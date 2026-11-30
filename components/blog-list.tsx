'use client'

import { useMemo, useState } from 'react'
import { PostCard } from '@/components/post-card'

type Item = { id: string; slug: string; title: string; excerpt: string; featuredImage: string; category: string; publishedAt: string | null }
const PAGE = 9

export function BlogList({ posts }: { posts: Item[] }) {
  const [q, setQ] = useState(''); const [category, setCategory] = useState(''); const [shown, setShown] = useState(PAGE)
  const categories = useMemo(() => Array.from(new Set(posts.map((p) => p.category))), [posts])
  const filtered = useMemo(() => { const needle = q.trim().toLowerCase(); return posts.filter((p) => (!category || p.category === category) && (!needle || p.title.toLowerCase().includes(needle) || p.excerpt.toLowerCase().includes(needle))) }, [posts, q, category])
  return <>
    <div className="filters">
      <input type="search" placeholder="Search posts…" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE) }} aria-label="Search posts" />
      {categories.length > 1 && <div className="chips" role="group" aria-label="Filter by category"><button type="button" className="chip" aria-pressed={!category} onClick={() => { setCategory(''); setShown(PAGE) }}>All</button>{categories.map((c) => <button type="button" key={c} className="chip" aria-pressed={category === c} onClick={() => { setCategory(c); setShown(PAGE) }}>{c}</button>)}</div>}
    </div>
    {filtered.length === 0 ? <div className="empty">No posts found.</div> : <div className="grid">{filtered.slice(0, shown).map((p, i) => <PostCard key={p.id} post={p} priority={i < 3} />)}</div>}
    {filtered.length > shown && <div className="load-more"><button type="button" className="btn btn-outline" onClick={() => setShown((n) => n + PAGE)}>Load more</button></div>}
  </>
}
