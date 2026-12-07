import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChatLoader } from '@/components/chat-loader'
import { AboutView } from '@/components/about-view'
import { ContactForm } from '@/components/contact-form'
import { PublicShell } from '@/components/site-shell'
import { getPageCopy, getPublishedCommunities, getPublishedGallery, getPublishedTeam, pageDefaults } from '@/lib/site-data'

export const revalidate = 60
export const dynamicParams = false
const pages = ['about', 'communities', 'gallery', 'team', 'contact']
const pageTitles: Record<string, string> = { about: 'About Us', communities: 'Communities', gallery: 'Gallery', team: 'Our Team', contact: 'Contact Us' }

export function generateStaticParams() { return pages.map((slug) => ({ slug })) }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const title = pageTitles[slug] || 'UNCON'
  const description = pageDefaults[slug]?.intro || 'UNCON, the USA-Nepal Community Outreach Network.'
  return { title, description, alternates: { canonical: `/${slug}` }, openGraph: { title: `${title} | UNCON`, description, url: `/${slug}` } }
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
  return <div style={{ aspectRatio: '16 / 9', margin: '28px 0' }}><iframe src={embedUrl} title={title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" style={{ width: '100%', height: '100%', border: 0, borderRadius: 8 }} /></div>
}

const Empty = ({ text }: { text: string }) => <div className="empty">{text}</div>

export default async function ContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!pages.includes(slug)) notFound()
  // Only load what this particular page shows.
  const [copy, communities, gallery, team] = await Promise.all([
    getPageCopy(slug),
    slug === 'communities' ? getPublishedCommunities() : [],
    slug === 'gallery' ? getPublishedGallery() : [],
    slug === 'team' ? getPublishedTeam() : [],
  ])
  return <PublicShell><main>
    <section className={`page-hero${slug === 'about' ? ' page-hero-about' : ''}`}><div className="wrap"><p className="eyebrow">{copy.eyebrow}</p><h1>{copy.title}</h1><p>{copy.intro}</p></div></section>
    {slug === 'about' ? <AboutView body={copy.body} imageUrl={copy.imageUrl} video={<VideoBlock url={copy.videoUrl} title={`${pageTitles[slug]} video`} />} /> : <section className="section"><div className="wrap">
      {copy.body && slug !== 'contact' && <div className="content-body">{copy.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>}
      {copy.imageUrl && slug !== 'contact' && <img src={copy.imageUrl} alt="" loading="lazy" decoding="async" width={1100} height={620} style={{ borderRadius: 8, margin: '24px 0', maxWidth: 900, width: '100%' }} />}
      <VideoBlock url={copy.videoUrl} title={`${pageTitles[slug]} video`} />
      {slug === 'communities' && (communities.length ? <div className="grid" style={{ marginTop: 24 }}>{communities.map((c) => <article className="card" key={c.id}><div className="card-img">{c.imageUrl ? <img src={c.imageUrl} alt="" loading="lazy" decoding="async" width={640} height={400} /> : <div className="card-img-empty" style={{ height: '100%' }}>UNCON</div>}</div><div className="card-body"><div className="card-meta"><span className="tag">{c.location}</span></div><h3>{c.name}</h3><p>{c.summary}</p></div></article>)}</div> : <Empty text="Our communities will be listed here soon." />)}
      {slug === 'gallery' && (gallery.length ? <div className="gallery-grid">{gallery.map((g) => <figure className="gallery-item" key={g.id}><img src={g.imageUrl} alt={g.altText} loading="lazy" decoding="async" width={600} height={450} /><figcaption><strong>{g.title}</strong><span>{g.location || g.category}</span></figcaption></figure>)}</div> : <Empty text="Photos will be added to the gallery soon." />)}
      {slug === 'team' && (team.length ? <div className="team-grid">{team.map((p) => <article className="team-card" key={p.id}><div className="team-photo">{p.imageUrl ? <img src={p.imageUrl} alt={p.name} loading="lazy" decoding="async" width={160} height={160} /> : null}</div><h2>{p.name}</h2><span className="role">{p.role}</span>{p.bio && <p>{p.bio}</p>}</article>)}</div> : <Empty text="Team profiles will be added soon." />)}
      {slug === 'contact' && <div className="contact-layout"><aside className="contact-info"><h2>Get in touch</h2><p>{copy.body}</p><address>USA-NEPAL Community Outreach Network<br />5407 Lowrie Road<br />Colleyville TX 76034<br />United States</address><p><a href="mailto:info@usanepalnetwork.org">info@usanepalnetwork.org</a></p><p><a href="https://www.facebook.com/OURUNCON/" target="_blank" rel="noopener noreferrer">Follow us on Facebook</a></p></aside><ContactForm /></div>}
    </div></section>}
    <ChatLoader />
  </main></PublicShell>
}
