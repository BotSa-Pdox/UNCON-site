import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ChatLoader } from '@/components/chat-loader'
import { PostCard } from '@/components/post-card'
import { ShareButtons } from '@/components/share-buttons'
import { PublicShell } from '@/components/site-shell'
import { formatDate } from '@/lib/format'
import { readingMinutes } from '@/lib/sanitize'
import { siteUrl } from '@/lib/site-url'
import { getPostBySlug, getRelatedPosts } from '@/lib/site-data'

export const revalidate = 60
type Props = { params: Promise<{ slug: string }> }

// Pages are generated on the first visit and then cached (see `revalidate`); nothing needs the database at build time.
export function generateStaticParams() { return [] }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPostBySlug((await params).slug)
  if (!post) return { title: 'Post not found' }
  const image = post.featuredImage ? (post.featuredImage.startsWith('/') ? `${siteUrl()}${post.featuredImage}` : post.featuredImage) : undefined
  return {
    title: post.title, description: post.excerpt, alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: 'article', title: post.title, description: post.excerpt, url: `/blog/${post.slug}`, publishedTime: post.publishedAt?.toISOString(), authors: [post.author], images: image ? [image] : undefined },
    twitter: { card: image ? 'summary_large_image' : 'summary', title: post.title, description: post.excerpt, images: image ? [image] : undefined },
  }
}

export default async function PostPage({ params }: Props) {
  const post = await getPostBySlug((await params).slug)
  if (!post) notFound()
  const related = await getRelatedPosts(post, 3)
  const url = `${siteUrl()}/blog/${post.slug}`
  const jsonLd = { '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: post.excerpt, datePublished: post.publishedAt?.toISOString(), dateModified: post.updatedAt.toISOString(), author: { '@type': 'Person', name: post.author }, publisher: { '@type': 'Organization', name: 'UNCON' }, mainEntityOfPage: url, ...(post.featuredImage ? { image: post.featuredImage.startsWith('/') ? `${siteUrl()}${post.featuredImage}` : post.featuredImage } : {}) }
  return <PublicShell><main>
    <article className="article">
      <p className="crumbs"><Link href="/blog">News &amp; Events</Link> / <span>{post.category}</span></p>
      <h1 className="article-title">{post.title}</h1>
      <div className="article-meta"><span>By {post.author}</span><span>{formatDate(post.publishedAt)}</span><span>{readingMinutes(post.content)} min read</span></div>
      {post.featuredImage && <img className="article-hero" src={post.featuredImage} alt={post.title} width={1200} height={675} decoding="async" fetchPriority="high" />}
      <div className="prose" dangerouslySetInnerHTML={{ __html: post.content }} />
      {post.tags.length > 0 && <div className="tags">{post.tags.map((t) => <span className="tag" key={t}>#{t}</span>)}</div>}
      <ShareButtons url={url} title={post.title} />
    </article>
    {related.length > 0 && <section className="section section-soft"><div className="wrap"><div className="section-head"><h2>Recent posts</h2><Link href="/blog" className="text-link">See all →</Link></div><div className="grid">{related.map((p) => <PostCard key={p.id} post={p} />)}</div></div></section>}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    <ChatLoader />
  </main></PublicShell>
}
