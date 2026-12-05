import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ChatLoader } from '@/components/chat-loader'
import { PostCard } from '@/components/post-card'
import { ShareButtons } from '@/components/share-buttons'
import { PublicShell } from '@/components/site-shell'
import { siteUrl } from '@/lib/site-url'
import { getPostsBySlugs, getProjectBySlug, projectStatus } from '@/lib/site-data'

export const revalidate = 60
type Props = { params: Promise<{ slug: string }> }

// Pages are generated on the first visit and then cached (see `revalidate`); nothing needs the database at build time.
export function generateStaticParams() { return [] }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProjectBySlug((await params).slug)
  if (!project) return { title: 'Project not found' }
  const image = project.imageUrl ? (project.imageUrl.startsWith('/') ? `${siteUrl()}${project.imageUrl}` : project.imageUrl) : undefined
  return { title: project.title, description: project.excerpt, alternates: { canonical: `/projects/${project.slug}` }, openGraph: { title: project.title, description: project.excerpt, url: `/projects/${project.slug}`, images: image ? [image] : undefined } }
}

export default async function ProjectPage({ params }: Props) {
  const project = await getProjectBySlug((await params).slug)
  if (!project) notFound()
  const related = await getPostsBySlugs(project.relatedPosts)
  const completed = projectStatus(project.status) === 'completed'
  const paragraphs = project.description.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  const jsonLd = { '@context': 'https://schema.org', '@type': 'WebPage', name: project.title, description: project.excerpt, url: `${siteUrl()}/projects/${project.slug}`, isPartOf: { '@id': `${siteUrl()}/#website` }, publisher: { '@id': `${siteUrl()}/#organization` }, breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Projects', item: `${siteUrl()}/projects` }, { '@type': 'ListItem', position: 2, name: project.title }] }, ...(project.imageUrl ? { primaryImageOfPage: project.imageUrl.startsWith('/') ? `${siteUrl()}${project.imageUrl}` : project.imageUrl } : {}) }
  return <PublicShell><main>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    <article className="article">
      <p className="crumbs"><Link href="/projects">Projects</Link> / <span>{project.title}</span></p>
      <h1 className="article-title">{project.title}</h1>
      <dl className="facts">
        <div><dt>Status</dt><dd>{completed ? 'Completed' : 'Ongoing'}</dd></div>
        {project.location && <div><dt>Location</dt><dd>{project.location}</dd></div>}
        {project.duration && <div><dt>Duration</dt><dd>{project.duration}</dd></div>}
      </dl>
      {project.imageUrl && <img className="article-hero" src={project.imageUrl} alt={project.title} width={1200} height={675} decoding="async" fetchPriority="high" />}
      <div className="prose">{paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
      {project.objectives.length > 0 && <div className="detail-block" style={{ marginTop: 32 }}><h2>Objectives</h2><ul>{project.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul></div>}
      {project.activities.length > 0 && <div className="detail-block"><h2>Activities</h2><ul>{project.activities.map((a, i) => <li key={i}>{a}</li>)}</ul></div>}
      {project.gallery.length > 0 && <div className="detail-block"><h2>Photos</h2><div className="photo-grid">{project.gallery.map((src, i) => <img key={src + i} src={src} alt={`${project.title}, photo ${i + 1}`} loading="lazy" decoding="async" width={440} height={330} />)}</div></div>}
      <ShareButtons url={`${siteUrl()}/projects/${project.slug}`} title={project.title} />
    </article>
    {related.length > 0 && <section className="section section-soft"><div className="wrap"><div className="section-head"><h2>Updates about this project</h2></div><div className="grid">{related.map((p) => <PostCard key={p.id} post={p} />)}</div></div></section>}
    <ChatLoader />
  </main></PublicShell>
}
