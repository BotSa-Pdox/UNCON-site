import { requireAdmin } from '@/lib/admin'
import { AdminShell } from '@/components/admin/shell'

// Every page in this group is private and always rendered fresh.
export const dynamic = 'force-dynamic'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin()
  return <AdminShell email={user.email}>{children}</AdminShell>
}
