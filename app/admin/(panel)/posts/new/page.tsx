import { PostEditor } from '@/components/admin/post-editor'
import { emptyPost } from '@/lib/admin-forms'
export const metadata = { title: 'New blog post' }
export default function Page() { return <PostEditor initial={emptyPost()} categories={[]} /> }
