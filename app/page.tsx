import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, GraduationCap, HandHeart, HeartPulse, Users, Utensils } from 'lucide-react'
import { Wind } from '@/components/wind'
import { HeroLogo } from '@/components/hero-logo'
import { CountUp } from '@/components/count-up'
import { ChatLoader } from '@/components/chat-loader'
import { PostCard } from '@/components/post-card'
import { Reveal } from '@/components/reveal'
import { PublicShell } from '@/components/site-shell'
import { formatDate } from '@/lib/format'
import { volunteerUrl } from '@/lib/site-url'
import { getPageCopy, getPublishedPosts, getPublishedProjects, projectStatus } from '@/lib/site-data'

export const metadata = { alternates: { canonical: '/' } }

// Cached for speed; saving in the admin panel refreshes it immediately.
export const revalidate = 60

const focusAreas = [
  { icon: Utensils, title: 'Hunger & poverty relief', text: 'Working with local partners so families facing hardship have food and a path to stability.' },
  { icon: HeartPulse, title: 'Health care support', text: 'Backing health care activities that reach underprivileged people in Nepal and beyond.' },
  { icon: GraduationCap, title: 'Education & youth', text: 'Helping students and young people learn, grow and lead change in their own communities.' },
]
const partners = ['Shreejana Development Centre', 'Child Development Society', 'National Youth Council', 'Lions Club of Narayangarh Diyalo', 'Aama Foundation']
// TODO: replace with your verified figures before launch. These are placeholders, not real data.
const impactStats = [{ value: '1,200+', label: 'Students Supported' }, { value: '40+', label: 'Local Projects' }]

export default async function HomePage() {
  const [copy, posts, projects] = await Promise.all([getPageCopy('home'), getPublishedPosts(8), getPublishedProjects(3)])
  const story = posts.find((p) => p.category.toLowerCase() === 'stories')
  const latest = posts.filter((p) => p.id !== story?.id).slice(0, 3)
  return <PublicShell><main id="main">
    <section className="hero hero-split hero-clean">
      <div className="hero-bg" aria-hidden="true"><i /><i /><i /></div>
      <div className="wrap hero-grid"><div className="hero-inner">
        <HeroLogo />
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1 aria-label={copy.title}>{copy.title.split(' ').map((w, i) => <span className="word" aria-hidden="true" style={{ ['--i' as string]: i }} key={i}>{w}&nbsp;</span>)}</h1>
        <p className="lead">{copy.intro}</p>
        <div className="hero-actions">
          <Link className="btn btn-navy" href="/contact?interest=member">Become a member <ArrowRight size={18} aria-hidden="true" /></Link>
          <Link className="btn btn-line" href="/projects">See our projects</Link>
        </div>
        <ul className="hero-trust" aria-label="About UNCON"><li>Community-led</li><li>USA ↔ Nepal</li><li>Volunteer powered</li></ul>
        <p className="hero-sub"><a className="hero-link" href={volunteerUrl} target="_blank" rel="noopener noreferrer">Volunteer with PVSA</a></p>
      </div>
      <div className="hero-art">
        {/* The line and the photo's left edge share one slant: both use the same 8-unit lean over the full height. */}
        <svg className="hero-divider" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="heroLine" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop offset="0" stopColor="#E0A526" stopOpacity="0" /><stop offset=".2" stopColor="#E0A526" /><stop offset=".8" stopColor="#E0A526" /><stop offset="1" stopColor="#E0A526" stopOpacity="0" /></linearGradient></defs>
          <line x1="8" y1="0" x2="0" y2="100" stroke="url(#heroLine)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {/* A short pale streak of light that runs down the line every few seconds. */}
          <linearGradient id="heroShine" gradientUnits="userSpaceOnUse" x1="0" y1="-30" x2="0" y2="0"><stop offset="0" stopColor="#FFF4CC" stopOpacity="0" /><stop offset=".5" stopColor="#FFF4CC" stopOpacity=".95" /><stop offset="1" stopColor="#FFF4CC" stopOpacity="0" />
            <animate attributeName="y1" values="-30;100;100" keyTimes="0;.5;1" dur="7s" begin="1.6s" repeatCount="indefinite" /><animate attributeName="y2" values="0;130;130" keyTimes="0;.5;1" dur="7s" begin="1.6s" repeatCount="indefinite" /></linearGradient>
          <line className="hero-shine" x1="8" y1="0" x2="0" y2="100" stroke="url(#heroShine)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="hero-line-m" aria-hidden="true" />
        <div className="hero-photo"><Image src="/uncon-image.png" alt="Smiling students at a UNCON-supported school" fill priority sizes="(max-width: 860px) 100vw, 520px" />
          <div className="hero-caption"><Users size={18} aria-hidden="true" /><span><strong>100% community-led</strong><small>USA ↔ Nepal volunteers</small></span></div></div>
      </div></div></section>

    <section className="section"><div className="wrap"><div className="welcome"><Reveal className="welcome-copy"><p className="eyebrow">Welcome to UNCON</p><h2>Working with communities, side by side.</h2><p>{copy.body}</p><Link href="/about" className="text-link">Learn more about us →</Link></Reveal>
      {story ? <Reveal delay={120}><Link href={`/blog/${story.slug}`} className="card"><div className="card-img">{story.featuredImage ? <img src={story.featuredImage} alt={story.title} loading="lazy" decoding="async" width={640} height={400} /> : <div className="card-img-empty" style={{ height: '100%' }}>UNCON</div>}</div><div className="card-body"><div className="card-meta"><span className="tag tag-live">Stories with impact</span><span>{formatDate(story.publishedAt)}</span></div><h3>{story.title}</h3><p>{story.excerpt}</p><span className="card-more">Read the story →</span></div></Link></Reveal>
        : <Reveal delay={120}><div className="collage" aria-hidden="true">
            <img className="collage-a" src={projects[0]?.imageUrl || '/uncon-image.png'} style={projects[0]?.imageUrl ? undefined : { objectPosition: '78% 50%' }} alt="" loading="lazy" decoding="async" width={640} height={400} />
            <img className="collage-b" src={projects[1]?.imageUrl || latest[0]?.featuredImage || '/uncon-image.png'} style={projects[1]?.imageUrl || latest[0]?.featuredImage ? undefined : { objectPosition: '18% 50%' }} alt="" loading="lazy" decoding="async" width={640} height={400} />
            <div className="impact-badge"><span className="impact-badge-icon"><Users size={20} /></span><span><strong>100%</strong><small>Community-Led</small></span></div>
          </div></Reveal>}
    </div>
    <Reveal className="stats-bar"><>{impactStats.map((stat) => <div className="stat" key={stat.label}><strong><CountUp value={stat.value} /></strong><span>{stat.label}</span></div>)}</></Reveal>
    </div></section>

    <section className="section focus"><div className="wrap"><div className="section-head" style={{ justifyContent: 'center', textAlign: 'center' }}><div><p className="eyebrow">What we do</p><h2>Where we focus our work</h2></div></div>
      <Reveal><div className="focus-grid">{focusAreas.map(({ icon: Icon, title, text }) => <div className="focus-card" key={title}><span className="focus-icon"><Icon size={26} aria-hidden="true" /></span><h3>{title}</h3><p>{text}</p></div>)}</div></Reveal></div></section>

    <section className="section section-soft has-wind"><Wind variant="gold" /><div className="wrap"><div className="section-head"><div><p className="eyebrow">Latest events</p><h2>News &amp; events</h2></div><Link href="/blog" className="text-link">All news &amp; events →</Link></div>
      {latest.length ? <Reveal><div className="grid">{latest.map((p) => <PostCard key={p.id} post={p} />)}</div></Reveal> : <div className="empty">New stories and events will appear here soon.</div>}</div></section>

    <section className="section"><div className="wrap"><div className="section-head"><div><p className="eyebrow">Our work</p><h2>Projects we are proud of</h2></div><Link href="/projects" className="text-link">All projects →</Link></div>
      {projects.length ? <Reveal><div className="grid">{projects.map((p) => <Link key={p.id} href={`/projects/${p.slug}`} className="card"><div className="card-img">{p.imageUrl ? <img src={p.imageUrl} alt={p.title} loading="lazy" decoding="async" width={640} height={400} /> : <div className="card-img-empty" style={{ height: '100%' }}>UNCON</div>}</div><div className="card-body"><div className="card-meta"><span className={`tag ${projectStatus(p.status) === 'completed' ? 'tag-done' : ''}`}>{projectStatus(p.status) === 'completed' ? 'Completed' : 'Ongoing'}</span>{p.location && <span>{p.location}</span>}</div><h3>{p.title}</h3><p>{p.excerpt}</p><span className="card-more">View project →</span></div></Link>)}</div></Reveal> : <div className="empty">Projects will be listed here soon.</div>}</div></section>

    <section className="cta-band has-wind"><Wind variant="light" /><div className="wrap"><Reveal><div className="cta-inner"><span className="cta-icon"><HandHeart size={28} aria-hidden="true" /></span><div className="cta-copy"><h2>Create a long lasting impact with us</h2><p>Your donation can empower a sector of a needy and struggling community.</p></div><div className="cta-actions"><Link className="btn btn-ghost-light" href="/contact?interest=member">Become a member</Link></div></div></Reveal></div></section>

    <section className="section"><div className="wrap"><div className="section-head"><div><p className="eyebrow">Be a part of our community</p><h2>Join us</h2></div></div>
      <Reveal><div className="join-grid"><div className="join-card"><h3>Become a member</h3><p>Join the UNCON network and help shape our work in Nepal and beyond.</p><Link href="/contact?interest=member" className="btn btn-blue">Join now</Link></div>
        <div className="join-card"><h3>PVSA / Volunteer registration</h3><p>Give your time and skills to support our programs and events.</p><a href={volunteerUrl} target="_blank" rel="noopener noreferrer" className="btn btn-red">Register now</a></div></div></Reveal></div></section>

    <section className="section section-soft"><div className="wrap"><div className="section-head" style={{ justifyContent: 'center', textAlign: 'center' }}><div><p className="eyebrow">Together we do more</p><h2>Our partners</h2></div></div><Reveal><div className="marquee"><div className="marquee-track">{[...partners, ...partners].map((n, i) => <div className="partner" key={i} aria-hidden={i >= partners.length || undefined}>{n}</div>)}</div></div></Reveal></div></section>
    <ChatLoader />
  </main></PublicShell>
}
