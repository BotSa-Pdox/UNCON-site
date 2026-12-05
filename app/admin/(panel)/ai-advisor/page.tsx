import { desc } from 'drizzle-orm'
import { db } from '@/lib/db'
import { aiRecommendations } from '@/lib/db/schema'
import { AdvisorPanel } from '@/components/admin/advisor-panel'
import type { Report } from '@/lib/ai-advisor'

export const metadata = { title: 'AI project advisor' }

export default async function AdvisorPage() {
  const rows = await db.select().from(aiRecommendations).orderBy(desc(aiRecommendations.createdAt)).limit(10)
  return <div>
    <div className="adm-page-head"><div><h1>AI project advisor</h1><p className="adm-hint">Reads your project proposals and completed projects, researches current needs across Nepal, and suggests the projects UNCON should consider next. Only you can see this page.</p></div></div>
    <AdvisorPanel reports={rows.map((r) => ({ id: r.id, model: r.model, report: r.report as unknown as Report, sources: r.sources, inputCounts: r.inputCounts, createdAt: r.createdAt.toISOString() }))} />
  </div>
}
