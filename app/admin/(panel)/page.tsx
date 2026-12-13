import Link from 'next/link'
import { count, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { contactSubmissions, media, posts, projectProposals, projects } from '@/lib/db/schema'
import { formatDate } from '@/lib/format'

export const metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const [[postStats], [projectStats], [mediaStats], [inbox], recent, [proposalStats]] = await Promise.all([
    db.select({ published: sql<number>`coalesce(sum(${posts.status} = 'published'), 0)`.mapWith(Number), drafts: sql<number>`coalesce(sum(${posts.status} <> 'published'), 0)`.mapWith(Number) }).from(posts),
    db.select({ published: sql<number>`coalesce(sum(${projects.published}), 0)`.mapWith(Number), drafts: sql<number>`coalesce(sum(not ${projects.published}), 0)`.mapWith(Number) }).from(projects),
    db.select({ total: count() }).from(media),
    db.select({ total: count() }).from(contactSubmissions).where(eq(contactSubmissions.status, 'new')),
    db.select({ id: posts.id, title: posts.title, status: posts.status, updatedAt: posts.updatedAt }).from(posts).orderBy(desc(posts.updatedAt)).limit(5),
    db.select({ total: count() }).from(projectProposals).where(eq(projectProposals.status, 'new')),
  ])
  const cards = [
    { href: '/admin/posts', label: 'Blog posts', value: postStats.published, sub: `${postStats.drafts} draft${postStats.drafts === 1 ? '' : 's'}` },
    { href: '/admin/projects', label: 'Projects', value: projectStats.published, sub: `${projectStats.drafts} draft${projectStats.drafts === 1 ? '' : 's'}` },
    { href: '/admin/media', label: 'Images', value: mediaStats.total, sub: 'in the media library' },
    { href: '/admin/proposals', label: 'New proposals', value: proposalStats.total, sub: 'waiting for review' },
    { href: '/admin/chatbot', label: 'New messages', value: inbox.total, sub: 'from the contact form' },
  ]
  return <div>
    <div className="adm-page-head"><div><h1>Welcome back</h1><p className="adm-hint">Manage your website content here. Changes appear on the website right away.</p></div></div>
    <div className="adm-quick"><Link href="/admin/posts/new" className="adm-btn adm-btn-primary">+ Create New Blog</Link><Link href="/admin/projects/new" className="adm-btn">+ Create New Project</Link><Link href="/admin/media" className="adm-btn">Upload images</Link></div>
    <div className="adm-cards">{cards.map((c) => <Link key={c.href} href={c.href} className="adm-card"><span className="adm-card-value">{c.value}</span><span className="adm-card-label">{c.label}</span><span className="adm-hint">{c.sub}</span></Link>)}</div>
    <h2 className="adm-h2">Recently edited posts</h2>
    {recent.length === 0 ? <div className="adm-empty"><p>You have not written any posts yet.</p><Link href="/admin/posts/new" className="adm-btn adm-btn-primary">Write your first post</Link></div> :
      <ul className="adm-list">{recent.map((p) => <li key={p.id} className="adm-list-row"><div className="adm-list-main"><Link href={`/admin/posts/${p.id}`} className="adm-list-title">{p.title}</Link><span className="adm-hint">Edited {formatDate(p.updatedAt)}</span></div><span className={`adm-badge ${p.status === 'published' ? 'is-live' : ''}`}>{p.status === 'published' ? 'Published' : 'Draft'}</span></li>)}</ul>}
  </div>
}
