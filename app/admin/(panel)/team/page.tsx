import { RecordsManager } from '@/components/admin/records-manager'
import { teamConfig } from '@/lib/records-config'
export const metadata = { title: 'Team' }
export default function Page() { return <RecordsManager config={teamConfig} /> }
