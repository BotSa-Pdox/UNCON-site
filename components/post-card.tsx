import Link from 'next/link'
import { formatDate } from '@/lib/format'

type Card = { slug: string; title: string; excerpt: string; featuredImage: string; category: string; publishedAt: Date | string | null }

export function PostCard({ post, priority = false }: { post: Card; priority?: boolean }) {
  return <Link href={`/blog/${post.slug}`} className="card">
    <div className="card-img">{post.featuredImage ? <img src={post.featuredImage} alt={post.title} loading={priority ? 'eager' : 'lazy'} decoding="async" width={640} height={400} /> : <div className="card-img-empty" style={{ height: '100%' }}>UNCON</div>}</div>
    <div className="card-body"><div className="card-meta"><span className="tag">{post.category}</span><span>{formatDate(post.publishedAt)}</span></div><h3>{post.title}</h3><p>{post.excerpt}</p><span className="card-more">Read more →</span></div>
  </Link>
}
