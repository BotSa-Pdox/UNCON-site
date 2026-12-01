import Link from 'next/link'
import { Heart } from 'lucide-react'
import { NavLink } from '@/components/nav-link'
import { NewsletterForm } from '@/components/newsletter-form'
import { donateUrl } from '@/lib/site-url'

const links = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us', sub: [{ href: '/about', label: 'Our Mission' }, { href: '/team', label: 'Our Team' }] },
  { href: '/projects', label: 'Projects' },
  { href: '/communities', label: 'Communities' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/contact', label: 'Contact Us' },
]
const external = /^https?:/.test(donateUrl)

/** Mountains (Nepal) joined by a bridge (the USA–Nepal connection). */
function BrandMark() {
  return <svg className="brand-mark" viewBox="0 0 40 40" width="38" height="38" aria-hidden="true" focusable="false">
    <rect width="40" height="40" rx="10" fill="#1E293B" stroke="rgba(255,255,255,.28)" />
    <path d="M5 27 15 11l6 9 4-6 10 13Z" fill="#fff" />
    <path d="M4 32c7-9 25-9 32 0" fill="none" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
    <path d="M12 26.5v4M20 24.5v3.5M28 26.5v4" stroke="#DC2626" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
}

function Brand() {
  return <Link href="/" className="brand" aria-label="UNCON home"><BrandMark /><span className="brand-text"><span className="brand-name">UN<b>CON</b></span><span className="brand-sub">USA-Nepal Community Outreach Network</span></span></Link>
}

export function SiteHeader() {
  return <header className="site-header"><div className="wrap header-inner">
    <Brand />
    <nav className="desktop-nav" aria-label="Main navigation">{links.map((link) => link.sub
      ? <div className="nav-item" key={link.href}><NavLink href={link.href}>{link.label}</NavLink><div className="nav-sub">{link.sub.map((s) => <Link key={s.href} href={s.href}>{s.label}</Link>)}</div></div>
      : <NavLink key={link.href} href={link.href}>{link.label}</NavLink>)}</nav>
    <div className="header-actions">
      <a className="btn btn-red btn-donate" href={donateUrl} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}><Heart size={16} fill="currentColor" aria-hidden="true" />Donate</a>
      <details className="mobile-nav"><summary aria-label="Open menu"><span /><span /><span /></summary>
        <nav aria-label="Mobile navigation">{[...links.flatMap((l) => l.sub ? [l, { href: '/team', label: 'Our Team' }] : [l]), { href: donateUrl, label: 'Donate' }].map((l) => <Link key={l.href + l.label} href={l.href}>{l.label}</Link>)}</nav></details>
    </div>
  </div></header>
}

export function SiteFooter() {
  return <footer className="site-footer"><div className="wrap">
    <div className="footer-grid">
      <div><Brand /><address>5407 Lowrie Road<br />Colleyville TX 76034<br />United States<br /><a href="mailto:info@usanepalnetwork.org">info@usanepalnetwork.org</a></address></div>
      <div><h3>Quick links</h3><div className="footer-links">{links.filter((l) => l.href !== '/').map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}<Link href="/blog">News &amp; Events</Link></div></div>
      <div><h3>Get involved</h3><div className="footer-links"><a href={donateUrl}>Donate</a><Link href="/contact?interest=member">Become a member</Link><Link href="/contact?interest=volunteer">Volunteer</Link><a href="https://www.facebook.com/OURUNCON/" target="_blank" rel="noopener noreferrer">Facebook</a></div></div>
      <div><h3>Stay connected</h3><p style={{ fontSize: 15, marginBottom: 12 }}>Get news about our projects and events.</p><NewsletterForm /></div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} USA-NEPAL Community Outreach Network. All rights reserved.</span><Link href="/admin/login">Team sign in</Link></div>
  </div></footer>
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return <><SiteHeader />{children}<SiteFooter /></>
}
