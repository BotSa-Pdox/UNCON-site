'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'

const nav = [
  { href: '/admin', label: 'Dashboard', exact: true },
  { href: '/admin/posts', label: 'Blog posts' },
  { href: '/admin/projects', label: 'Projects' },
  { href: '/admin/proposals', label: 'Project proposals' },
  { href: '/admin/ai-advisor', label: 'AI project advisor' },
  { href: '/admin/media', label: 'Media library' },
  { href: '/admin/gallery', label: 'Gallery' },
  { href: '/admin/communities', label: 'Communities' },
  { href: '/admin/team', label: 'Team' },
  { href: '/admin/pages', label: 'Page text' },
  { href: '/admin/chatbot', label: 'Chatbot & inbox' },
]

export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  async function signOut() { await authClient.signOut(); router.push('/admin/login'); router.refresh() }
  return <div className="adm">
    <aside className="adm-sidebar">
      <Link href="/admin" className="adm-brand">UNCON <span>Admin</span></Link>
      <nav aria-label="Admin sections">{nav.map((item) => {
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + '/')
        return <Link key={item.href} href={item.href} className={active ? 'is-active' : ''} aria-current={active ? 'page' : undefined}>{item.label}</Link>
      })}</nav>
      <div className="adm-side-foot"><Link href="/" target="_blank">View website ↗</Link><span title={email}>{email}</span><button type="button" onClick={signOut}>Sign out</button></div>
    </aside>
    <main className="adm-content">{children}</main>
  </div>
}
