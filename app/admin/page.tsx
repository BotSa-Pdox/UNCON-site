import { requireAdmin } from '@/lib/admin'
import { AdminConsole } from '@/components/admin-console'

export const metadata = { title: 'Website dashboard | UNCON' }

export default async function AdminPage() {
  const user = await requireAdmin()
  return <AdminConsole email={user.email} />
}
