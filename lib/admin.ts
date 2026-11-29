import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

export async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (!session?.user || !allowedEmail || session.user.email.toLowerCase() !== allowedEmail) {
    redirect('/admin/login')
  }
  return session.user
}
