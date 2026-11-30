import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

export async function requireAdmin() {
  let session: Awaited<ReturnType<typeof auth.api.getSession>>
  try {
    session = await auth.api.getSession({ headers: await headers() })
  } catch (error) {
    console.error('Could not read the admin session. Is the database reachable?', error)
    throw new Error('The admin panel cannot reach the database right now. Check DATABASE_URL and your internet connection, then reload the page.')
  }
  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (!session?.user || !allowedEmail || session.user.email.toLowerCase() !== allowedEmail) {
    redirect('/admin/login')
  }
  return session.user
}
