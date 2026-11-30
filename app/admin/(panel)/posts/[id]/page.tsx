import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { posts } from '@/lib/db/schema'
import { PostEditor } from '@/components/admin/post-editor'
import { postToForm } from '@/lib/admin-forms'

export const metadata = { title: 'Edit blog post' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1)
  if (!post) notFound()
  const cats = await db.selectDistinct({ category: posts.category }).from(posts)
  return <PostEditor key={post.id} initial={postToForm({ ...post, publishedAt: post.publishedAt })} categories={cats.map((c) => c.category)} />
}
