import Link from 'next/link'
import type { ReactNode } from 'react'
import { Reveal } from '@/components/reveal'

const facts = [
  { value: '2014', label: 'Registered in Texas, USA' },
  { value: 'Nepal', label: 'Where our work is focused' },
  { value: 'Volunteer-led', label: 'Community-driven outreach' },
]

const focus = [
  { title: 'Disaster relief', text: 'Short- and long-term aid for communities hit by disaster.' },
  { title: 'Education', text: 'Supporting learning for children and young people.' },
  { title: 'Health care', text: 'Helping underprivileged people reach the care they need.' },
  { title: 'Child protection', text: 'Standing up for the safety and wellbeing of children.' },
  { title: 'Women empowerment', text: 'Opening doors to skills, income and independence.' },
]

/** Layout for the About page. All wording that editors manage (body text, image) still comes from the page content. */
export function AboutView({ body, imageUrl, video }: { body?: string; imageUrl?: string; video?: ReactNode }) {
  const [lead, ...rest] = (body || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  return <>
    <div className="wrap about-facts-wrap">
      <ul className="about-facts">{facts.map((f) => <li key={f.value}><strong>{f.value}</strong><span>{f.label}</span></li>)}</ul>
    </div>

    <section className="section about-story-section">
      <div className={`wrap about-grid${imageUrl ? '' : ' no-figure'}`}>
        <Reveal className="about-story">
          {lead && <p className="about-lead">{lead}</p>}
          {rest.map((p, i) => <p key={i}>{p}</p>)}
          {video}
          <Link href="/team" className="text-link">Meet our team →</Link>
        </Reveal>
        {imageUrl && <Reveal className="about-figure" delay={120}>
          <img src={imageUrl} alt="" loading="lazy" decoding="async" width={900} height={1100} />
        </Reveal>}
      </div>
    </section>

    <section className="section section-soft about-focus">
      <div className="wrap">
        <Reveal className="about-focus-head"><p className="eyebrow">What we do</p><h2>Where our efforts go</h2></Reveal>
        <ol className="about-pillars">{focus.map((f, i) => <li key={f.title}>
          <Reveal delay={i * 70}><span className="num">{String(i + 1).padStart(2, '0')}</span><h3>{f.title}</h3><p>{f.text}</p></Reveal>
        </li>)}</ol>
      </div>
    </section>

    <section className="about-cta"><div className="wrap">
      <Reveal>
        <h2>Be part of the work</h2>
        <p>Volunteer your time, become a member, or support a project in Nepal.</p>
        <div className="about-cta-actions"><Link href="/contact?interest=volunteer" className="btn btn-gold">Volunteer</Link><Link href="/contact?interest=support" className="btn btn-glass">Donate</Link></div>
      </Reveal>
    </div></section>
  </>
}
