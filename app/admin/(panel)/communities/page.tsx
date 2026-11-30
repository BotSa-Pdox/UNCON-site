import { RecordsManager } from '@/components/admin/records-manager'
import { communitiesConfig } from '@/lib/records-config'
export const metadata = { title: 'Communities' }
export default function Page() { return <RecordsManager config={communitiesConfig} /> }
