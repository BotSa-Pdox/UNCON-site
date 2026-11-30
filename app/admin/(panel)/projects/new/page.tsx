import { ProjectEditor } from '@/components/admin/project-editor'
import { emptyProject } from '@/lib/admin-forms'
export const metadata = { title: 'New project' }
export default function Page() { return <ProjectEditor initial={emptyProject()} /> }
