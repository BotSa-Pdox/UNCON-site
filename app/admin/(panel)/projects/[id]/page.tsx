import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import { ProjectEditor } from '@/components/admin/project-editor'
import { projectToForm } from '@/lib/admin-forms'

export const metadata = { title: 'Edit project' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1)
  if (!project) notFound()
  return <ProjectEditor key={project.id} initial={projectToForm(project)} />
}
