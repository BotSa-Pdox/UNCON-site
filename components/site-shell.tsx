import Link from 'next/link'
import { ArrowUpRight, ChevronRight } from 'lucide-react'

const links = [
  { href: '/about', label: 'About' },
  { href: '/initiatives', label: 'Initiatives' },
  { href: '/communities', label: 'Communities' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/team', label: 'Our people' },
]

export function SiteHeader() {
  return <header className="site-header"><div className="header-inner">
    <Link href="/" className="brand" aria-label="UNCON home"><span className="brand-mark">u.</span><span className="brand-word">uncon<span className="brand-period">.</span></span></Link>
    <nav className="desktop-nav" aria-label="Main navigation">{links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}</nav>
    <Link className="header-cta" href="/contact">Let&apos;s connect <ArrowUpRight size={15} aria-hidden="true" /></Link>
    <details className="mobile-nav"><summary aria-label="Open navigation"><span /><span /><span /></summary><nav aria-label="Mobile navigation">{links.map((link) => <Link key={link.href} href={link.href}>{link.label}<ChevronRight size={15} /></Link>)}<Link href="/contact">Get in touch <ArrowUpRight size={15} /></Link></nav></details>
  </div></header>
}

export function SiteFooter() {
  return <footer className="site-footer"><div className="footer-main"><div className="footer-brand"><Link href="/" className="brand brand-light"><span className="brand-mark">u.</span><span className="brand-word">uncon<span className="brand-period">.</span></span></Link><p>Community, connected.<br />Change, locally led.</p></div><div className="footer-links"><span className="footer-label">Explore</span>{links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}</div><div className="footer-links"><span className="footer-label">Say hello</span><Link href="/contact">Contact us <ArrowUpRight size={14} /></Link><Link href="/admin/login">Team sign in</Link></div><Link href="/contact" className="footer-cta">A better future is built together.<span>Start a conversation <ArrowUpRight size={16} /></span></Link></div><div className="footer-bottom"><span>© {new Date().getFullYear()} UNCON. All rights reserved.</span><span>Built around community.</span></div></footer>
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return <><SiteHeader />{children}<SiteFooter /></>
}
