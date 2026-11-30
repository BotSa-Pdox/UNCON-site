import { RecordsManager } from '@/components/admin/records-manager'
import { galleryConfig } from '@/lib/records-config'
export const metadata = { title: 'Gallery' }
export default function Page() { return <RecordsManager config={galleryConfig} /> }
