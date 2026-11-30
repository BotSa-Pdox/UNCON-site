import Image from 'next/image'
import Link from 'next/link'
import { ChatLoader } from '@/components/chat-loader'
import { PostCard } from '@/components/post-card'
import { PublicShell } from '@/components/site-shell'
import { formatDate } from '@/lib/format'
import { donateUrl, volunteerUrl } from '@/lib/site-url'
import { getPageCopy, getPublishedPosts, getPublishedProjects, projectStatus } from '@/lib/site-data'

// Cached for speed; saving in the admin panel refreshes it immediately.
export const revalidate = 60

const partners = ['Shreejana Development Centre', 'Child Development Society', 'National Youth Council', 'Lions Club of Narayangarh Diyalo', 'Aama Foundation']
const donateProps = /^https?:/.test(donateUrl) ? { target: '_blank', rel: 'noopener noreferrer' } : {}

export default async function HomePage() {
  const [copy, posts, projects] = await Promise.all([getPageCopy('home'), getPublishedPosts(8), getPublishedProjects(3)])
  const story = posts.find((p) => p.category.toLowerCase() === 'stories')
  const latest = posts.filter((p) => p.id !== story?.id).slice(0, 3)
  return <PublicShell><main>
    <section className="hero"><div className="hero-media"><Image src="/uncon-hero.webp" alt="" fill priority sizes="100vw" quality={70} /></div>
      <div className="wrap"><div className="hero-inner">
        <p className="eyebrow">{copy.eyebrow}</p><h1>{copy.title}</h1><p className="lead">{copy.intro}</p>
        <div className="hero-actions"><a className="btn btn-red" href={donateUrl} {...donateProps}>Donate</a><Link className="btn btn-ghost-light" href="/contact?interest=member">Become a member</Link><a className="btn btn-ghost-light" href={volunteerUrl} target="_blank" rel="noopener noreferrer">PVSA volunteer</a></div>
      </div></div></section>

    <section className="section"><div className="wrap welcome"><div><p className="eyebrow">Welcome to UNCON</p><h2>Working with communities, side by side.</h2><p>{copy.body}</p><Link href="/about" className="text-link">Learn more about us →</Link></div>
      {story ? <Link href={`/blog/${story.slug}`} className="card"><div className="card-img">{story.featuredImage ? <img src={story.featuredImage} alt="" loading="lazy" decoding="async" width={640} height={400} /> : <div className="card-img-empty" style={{ height: '100%' }}>UNCON</div>}</div><div className="card-body"><div className="card-meta"><span className="tag tag-live">Stories with impact</span><span>{formatDate(story.publishedAt)}</span></div><h3>{story.title}</h3><p>{story.excerpt}</p><span className="card-more">Read the story →</span></div></Link>
        : <div className="story-img" style={{ borderRadius: 8, overflow: 'hidden', minHeight: 260, background: 'var(--blue-soft)' }} aria-hidden="true" />}
    </div></section>

    <section className="section section-soft"><div className="wrap"><div className="section-head"><div><p className="eyebrow">Latest events</p><h2>News &amp; events</h2></div><Link href="/blog" className="text-link">All news &amp; events →</Link></div>
      {latest.length ? <div className="grid">{latest.map((p) => <PostCard key={p.id} post={p} />)}</div> : <div className="empty">New stories and events will appear here soon.</div>}</div></section>

    <section className="section"><div className="wrap"><div className="section-head"><div><p className="eyebrow">Our work</p><h2>Projects we are proud of</h2></div><Link href="/projects" className="text-link">All projects →</Link></div>
      {projects.length ? <div className="grid">{projects.map((p) => <Link key={p.id} href={`/projects/${p.slug}`} className="card"><div className="card-img">{p.imageUrl ? <img src={p.imageUrl} alt="" loading="lazy" decoding="async" width={640} height={400} /> : <div className="card-img-empty" style={{ height: '100%' }}>UNCON</div>}</div><div className="card-body"><div className="card-meta"><span className={`tag ${projectStatus(p.status) === 'completed' ? 'tag-done' : ''}`}>{projectStatus(p.status) === 'completed' ? 'Completed' : 'Ongoing'}</span>{p.location && <span>{p.location}</span>}</div><h3>{p.title}</h3><p>{p.excerpt}</p><span className="card-more">View project →</span></div></Link>)}</div> : <div className="empty">Projects will be listed here soon.</div>}</div></section>

    <section className="cta-band"><div className="wrap"><h2>Create a long lasting impact with us</h2><p>Your donation can empower a sector of a needy and struggling community.</p><a className="btn btn-white" href={donateUrl} {...donateProps}>Donate now</a></div></section>

    <section className="section"><div className="wrap"><div className="section-head"><div><p className="eyebrow">Be a part of our community</p><h2>Join us</h2></div></div>
      <div className="join-grid"><div className="join-card"><h3>Become a member</h3><p>Join the UNCON network and help shape our work in Nepal and beyond.</p><Link href="/contact?interest=member" className="btn btn-blue">Join now</Link></div>
        <div className="join-card"><h3>PVSA / Volunteer registration</h3><p>Give your time and skills to support our programs and events.</p><a href={volunteerUrl} target="_blank" rel="noopener noreferrer" className="btn btn-red">Register now</a></div></div></div></section>

    <section className="section section-soft"><div className="wrap"><div className="section-head" style={{ justifyContent: 'center', textAlign: 'center' }}><div><p className="eyebrow">Together we do more</p><h2>Our partners</h2></div></div><div className="partners">{partners.map((n) => <div className="partner" key={n}>{n}</div>)}</div></div></section>
    <ChatLoader />
  </main></PublicShell>
}
