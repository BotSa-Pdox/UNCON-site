import Link from 'next/link'
import { ChatLoader } from '@/components/chat-loader'
import { PublicShell } from '@/components/site-shell'
import { getPublishedProjects, projectStatus } from '@/lib/site-data'

export const revalidate = 60
export const metadata = { title: 'Projects', description: 'Projects and programs run by UNCON with communities in Nepal.', alternates: { canonical: '/projects' }, openGraph: { title: 'Projects | UNCON', description: 'Projects and programs run by UNCON with communities in Nepal.', url: '/projects' } }

export default async function ProjectsPage() {
  const projects = await getPublishedProjects()
  return <PublicShell><main>
    <section className="page-hero"><div className="wrap"><p className="eyebrow">What we do</p><h1>Projects</h1><p>Programs and initiatives that UNCON carries out with communities and partners.</p></div></section>
    <nav className="subnav" aria-label="Projects section"><div className="wrap"><Link href="/projects" aria-current="page">Projects</Link><Link href="/blog">News &amp; Events</Link></div></nav>
    <section className="section"><div className="wrap">{projects.length ? <div className="grid">{projects.map((p) => <Link key={p.id} href={`/projects/${p.slug}`} className="card"><div className="card-img">{p.imageUrl ? <img src={p.imageUrl} alt="" loading="lazy" decoding="async" width={640} height={400} /> : <div className="card-img-empty" style={{ height: '100%' }}>UNCON</div>}</div><div className="card-body"><div className="card-meta"><span className={`tag ${projectStatus(p.status) === 'completed' ? 'tag-done' : ''}`}>{projectStatus(p.status) === 'completed' ? 'Completed' : 'Ongoing'}</span>{p.location && <span>{p.location}</span>}{p.duration && <span>{p.duration}</span>}</div><h3>{p.title}</h3><p>{p.excerpt}</p><span className="card-more">View project →</span></div></Link>)}</div> : <div className="empty">No projects have been published yet.</div>}</div></section>
    <ChatLoader />
  </main></PublicShell>
}
