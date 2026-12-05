import Link from 'next/link'
import { BlogList } from '@/components/blog-list'
import { ChatLoader } from '@/components/chat-loader'
import { PublicShell } from '@/components/site-shell'
import { getPublishedPosts } from '@/lib/site-data'

export const revalidate = 60
export const metadata = { title: 'News & Events', description: 'News, stories and events from UNCON.', alternates: { canonical: '/blog' }, openGraph: { title: 'News & Events | UNCON', description: 'News, stories and events from UNCON.', url: '/blog' } }

export default async function BlogPage() {
  const posts = await getPublishedPosts(120)
  return <PublicShell><main>
    <section className="page-hero"><div className="wrap"><p className="eyebrow">Projects and events</p><h1>News &amp; Events</h1><p>Exciting projects and upcoming events: join us on our journey.</p></div></section>
    <nav className="subnav" aria-label="Projects section"><div className="wrap"><Link href="/projects">Projects</Link><Link href="/blog" aria-current="page">News &amp; Events</Link></div></nav>
    <section className="section"><div className="wrap">{posts.length ? <BlogList posts={posts.map((p) => ({ ...p, publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null }))} /> : <div className="empty">No posts have been published yet.</div>}</div></section>
    <ChatLoader />
  </main></PublicShell>
}
