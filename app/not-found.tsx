import Link from 'next/link'
import { PublicShell } from '@/components/site-shell'

export const metadata = { title: 'Page not found' }

export default function NotFound() {
  return <PublicShell><main className="section"><div className="wrap" style={{ textAlign: 'center' }}><p className="eyebrow">404</p><h1 style={{ fontSize: 40, marginBottom: 12 }}>We couldn’t find that page.</h1><p style={{ color: 'var(--muted)' }}>It may have been moved or unpublished.</p><p><Link className="btn btn-blue" href="/">Back to home</Link> <Link className="btn btn-outline" href="/blog">News &amp; Events</Link></p></div></main></PublicShell>
}
