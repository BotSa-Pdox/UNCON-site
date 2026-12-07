import { desc } from 'drizzle-orm'
import { db } from '@/lib/db'
import { projectProposals } from '@/lib/db/schema'
import { ProposalsManager } from '@/components/admin/proposals-manager'

export const metadata = { title: 'Project proposals' }

export default async function ProposalsPage() {
  const rows = await db.select().from(projectProposals).orderBy(desc(projectProposals.createdAt)).limit(300)
  return <div>
    <div className="adm-page-head"><div><h1>Project proposals</h1><p className="adm-hint">Ideas submitted by visitors from the website. Open a proposal to read it, change its status or reply.</p></div></div>
    <ProposalsManager rows={rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))} />
  </div>
}
