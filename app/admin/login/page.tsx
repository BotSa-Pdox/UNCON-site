import Link from 'next/link'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { authUser } from '@/lib/db/schema'
import { AdminLogin } from '@/components/admin-login'

export default async function AdminLoginPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user?.email.toLowerCase() === process.env.ADMIN_EMAIL?.trim().toLowerCase()) redirect('/admin')
  const allowedEmail = process.env.ADMIN_EMAIL || ''
  const [account] = allowedEmail ? await db.select({ id: authUser.id }).from(authUser).where(eq(authUser.email, allowedEmail.trim().toLowerCase())).limit(1) : []
  return <main className="admin-page"><div className="admin-login-card"><Link className="brand" href="/"><span className="brand-mark">u.</span><span className="brand-word">uncon<span className="brand-period">.</span></span></Link><p className="eyebrow" style={{ marginTop: 28, marginBottom: 0 }}>Private workspace</p><h1>Welcome back.</h1><p>Sign in to manage the UNCON website. Access is limited to the organization administrator.</p><AdminLogin allowedEmail={allowedEmail} accountExists={Boolean(account)} /><p className="admin-help" style={{ marginTop: 22 }}>First-time account setup requires the administrator email and one-time setup token.</p></div></main>
}
