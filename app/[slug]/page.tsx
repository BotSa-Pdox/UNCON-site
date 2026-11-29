import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { ChatWidget } from '@/components/chat-widget'
import { ContactForm } from '@/components/contact-form'
import { PublicShell } from '@/components/site-shell'
import { getPageCopy, getPublishedCommunities, getPublishedGallery, getPublishedProjects, getPublishedTeam, pageDefaults } from '@/lib/site-data'

const pageTitles: Record<string, string> = { about: 'About', initiatives: 'Initiatives', communities: 'Communities', gallery: 'Gallery', team: 'Our people', contact: 'Contact' }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return { title: pageTitles[slug] || 'UNCON' }
}

function PageCards({ items, type }: { items: Array<Record<string, unknown>>; type: string }) {
  if (!items.length) return <div className="page-list"><article className="page-list-card"><span>Coming into focus</span><h2>Stories are on their way.</h2><p>New {type} will be shared here as UNCON adds verified information.</p></article></div>
  return <div className="page-list">{items.map((item) => <article className="page-list-card" key={String(item.id)}><span>{String(item.category || item.location || item.role || 'UNCON')}</span><h2>{String(item.title || item.name)}</h2><p>{String(item.excerpt || item.summary || item.description || item.bio || '')}</p></article>)}</div>
}

function VideoBlock({ url, title }: { url?: string; title: string }) {
  if (!url) return null
  let embedUrl = ''
  try {
    const parsed = new URL(url)
    const host = parsed.hostname.toLowerCase()
    if (host === 'youtu.be') embedUrl = `https://www.youtube-nocookie.com/embed/${parsed.pathname.slice(1)}`
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)) {
      const id = parsed.searchParams.get('v') || parsed.pathname.split('/').filter(Boolean).at(-1)
      if (id && /^[\w-]{6,20}$/.test(id)) embedUrl = `https://www.youtube-nocookie.com/embed/${id}`
    }
    if (['vimeo.com', 'www.vimeo.com'].includes(host)) {
      const id = parsed.pathname.split('/').filter(Boolean).at(-1)
      if (id && /^\d+$/.test(id)) embedUrl = `https://player.vimeo.com/video/${id}`
    }
  } catch { return null }
  if (!embedUrl) return null
  return <div className="content-media"><iframe src={embedUrl} title={title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" style={{ width: '100%', height: '100%', border: 0 }} /></div>
}

export default async function ContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!pageTitles[slug]) notFound()
  const copy = await getPageCopy(slug)
  const [projects, communities, gallery, team] = await Promise.all([getPublishedProjects(), getPublishedCommunities(), getPublishedGallery(), getPublishedTeam()])
  return <PublicShell><main className="content-page"><section className="content-hero"><div className="content-hero-inner"><p className="eyebrow"><span className="eyebrow-dot" />{copy.eyebrow || pageDefaults[slug].eyebrow}</p><h1>{copy.title || pageDefaults[slug].title}</h1><p className="intro-text">{copy.intro || pageDefaults[slug].intro}</p></div></section><section className="content-body"><p>{copy.body || pageDefaults[slug].body}</p>
    {copy.imageUrl?.startsWith('/') ? <div className="content-media"><Image src={copy.imageUrl} alt="" fill sizes="(max-width: 768px) 100vw, 900px" /></div> : null}
    <VideoBlock url={copy.videoUrl} title={`${pageTitles[slug]} film`} />
    {slug === 'initiatives' && <PageCards items={projects as unknown as Array<Record<string, unknown>>} type="initiatives" />}
    {slug === 'communities' && <PageCards items={communities as unknown as Array<Record<string, unknown>>} type="communities" />}
    {slug === 'gallery' && (gallery.length ? <div className="gallery-grid">{gallery.map((image) => <figure className="gallery-card" key={image.id}><Image src={image.imageUrl} alt={image.altText} fill sizes="(max-width: 620px) 100vw, 33vw" unoptimized={image.imageUrl.startsWith('http')} /><figcaption><strong>{image.title}</strong><span>{image.location || image.category}</span></figcaption></figure>)}</div> : <PageCards items={[]} type="gallery images" />)}
    {slug === 'team' && (team.length ? <div className="team-grid">{team.map((person) => <article className="team-card" key={person.id}><div className="team-image">{person.imageUrl ? <Image src={person.imageUrl} alt={person.name} fill sizes="150px" unoptimized={person.imageUrl.startsWith('http')} /> : null}</div><h2>{person.name}</h2><span>{person.role}</span><p>{person.bio}</p></article>)}</div> : <PageCards items={[]} type="team profiles" />)}
    {slug === 'about' && <div style={{ marginTop: 32 }}><Link href="/team" className="text-link">Meet our people <ArrowRight size={16} /></Link></div>}
    {slug === 'contact' && <div className="contact-layout"><aside className="contact-aside"><h2>Tell us what you&apos;re thinking.</h2><p>Partnerships, local ideas, questions about our work—every good conversation has to start somewhere.</p><Link className="text-link" href="/initiatives">Learn about our initiatives <ArrowUpRight size={15} /></Link></aside><ContactForm /></div>}
    </section></main><ChatWidget /></PublicShell>
}
