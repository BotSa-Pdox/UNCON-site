import { sql } from 'drizzle-orm'
import { boolean, customType, datetime, index, int, longtext, mysqlTable, text, varchar } from 'drizzle-orm/mysql-core'

const longblob = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'longblob' })
// MariaDB stores JSON as LONGTEXT and returns a string, so it has to be parsed here.
const json = <T>(name: string) => customType<{ data: T; driverData: string }>({
  dataType: () => 'json',
  toDriver: (value) => JSON.stringify(value),
  fromDriver: (value) => (typeof value === 'string' ? JSON.parse(value) : value) as T,
})(name)
const time = (name: string) => datetime(name, { fsp: 3 })
const now = sql`CURRENT_TIMESTAMP(3)`
// Columns that are keys or indexed must be VARCHAR in MySQL.
const key = (name: string) => varchar(name, { length: 191 })

export const authUser = mysqlTable('user', {
  id: key('id').primaryKey(),
  name: text('name').notNull(),
  email: key('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: time('createdAt').notNull().default(now),
  updatedAt: time('updatedAt').notNull().default(now),
})

export const authSession = mysqlTable('session', {
  id: key('id').primaryKey(),
  expiresAt: time('expiresAt').notNull(),
  token: key('token').notNull().unique(),
  createdAt: time('createdAt').notNull().default(now),
  updatedAt: time('updatedAt').notNull().default(now),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: key('userId').notNull().references(() => authUser.id, { onDelete: 'cascade' }),
})

export const authAccount = mysqlTable('account', {
  id: key('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: key('userId').notNull().references(() => authUser.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: time('accessTokenExpiresAt'),
  refreshTokenExpiresAt: time('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: time('createdAt').notNull().default(now),
  updatedAt: time('updatedAt').notNull().default(now),
})

export const authVerification = mysqlTable('verification', {
  id: key('id').primaryKey(),
  identifier: key('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: time('expiresAt').notNull(),
  createdAt: time('createdAt').default(now),
  updatedAt: time('updatedAt').default(now),
})

export const projects = mysqlTable('projects', {
  id: key('id').primaryKey(), slug: key('slug').notNull().unique(), title: text('title').notNull(),
  excerpt: text('excerpt').notNull(), description: longtext('description').notNull(), category: text('category').notNull(),
  status: text('status').notNull().default('active'), location: text('location').notNull(), imageUrl: text('image_url').notNull().default(''),
  impact: json<string[]>('impact').notNull().default([]), published: boolean('published').notNull().default(true),
  gallery: json<string[]>('gallery').notNull().default([]), objectives: json<string[]>('objectives').notNull().default([]),
  activities: json<string[]>('activities').notNull().default([]), duration: text('duration').notNull().default(''),
  relatedPosts: json<string[]>('related_posts').notNull().default([]),
  userId: key('user_id').notNull().default('system'), createdAt: time('created_at').notNull().default(now),
  updatedAt: time('updated_at').notNull().default(now),
})

export const communities = mysqlTable('communities', {
  id: key('id').primaryKey(), slug: key('slug').notNull().unique(), name: text('name').notNull(), location: text('location').notNull(),
  summary: text('summary').notNull(), imageUrl: text('image_url').notNull().default(''),
  projectSlugs: json<string[]>('project_slugs').notNull().default([]), published: boolean('published').notNull().default(true),
  userId: key('user_id').notNull().default('system'), createdAt: time('created_at').notNull().default(now),
  updatedAt: time('updated_at').notNull().default(now),
})

export const galleryImages = mysqlTable('gallery_images', {
  id: key('id').primaryKey(), title: text('title').notNull(), category: text('category').notNull(), imageUrl: text('image_url').notNull(),
  altText: text('alt_text').notNull(), location: text('location').notNull().default(''), published: boolean('published').notNull().default(true),
  userId: key('user_id').notNull().default('system'), createdAt: time('created_at').notNull().default(now),
})

export const teamMembers = mysqlTable('team_members', {
  id: key('id').primaryKey(), name: text('name').notNull(), role: text('role').notNull(), bio: text('bio').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''), sortOrder: int('sort_order').notNull().default(0),
  published: boolean('published').notNull().default(true), userId: key('user_id').notNull().default('system'),
  createdAt: time('created_at').notNull().default(now),
})

export const siteContent = mysqlTable('site_content', {
  id: key('id').primaryKey(), section: key('section').notNull().unique(), content: json<Record<string, unknown>>('content').notNull().default({}),
  userId: key('user_id').notNull().default('system'), updatedAt: time('updated_at').notNull().default(now),
})

export const contactSubmissions = mysqlTable('contact_submissions', {
  id: key('id').primaryKey(), name: text('name').notNull(), email: key('email').notNull(), subject: text('subject').notNull().default(''),
  message: text('message').notNull(), status: key('status').notNull().default('new'), createdAt: time('created_at').notNull().default(now),
})

export const knowledgeEntries = mysqlTable('knowledge_entries', {
  id: key('id').primaryKey(), title: text('title').notNull(), sourceType: text('source_type').notNull().default('text'),
  sourceUrl: text('source_url').notNull().default(''), content: longtext('content').notNull(), chunks: json<string[]>('chunks').notNull().default([]),
  embeddings: json<number[][]>('embeddings').notNull().default([]), enabled: boolean('enabled').notNull().default(true),
  userId: key('user_id').notNull().default('system'), updatedAt: time('updated_at').notNull().default(now),
})

export const chatSettings = mysqlTable('chat_settings', {
  id: key('id').primaryKey().default('default'), botName: text('bot_name').notNull().default('UNCON Guide'),
  welcomeMessage: text('welcome_message').notNull().default('Hi, I’m here to help you learn about UNCON.'),
  systemPrompt: text('system_prompt').notNull().default('Answer visitors using only the supplied UNCON knowledge base.'),
  enabled: boolean('enabled').notNull().default(true), userId: key('user_id').notNull().default('system'),
  updatedAt: time('updated_at').notNull().default(now),
})

export const chatRateLimits = mysqlTable('chat_rate_limits', {
  key: key('key').primaryKey(), windowStart: time('window_start').notNull(),
  requestCount: int('request_count').notNull().default(0),
})

export const chatConversations = mysqlTable('chat_conversations', {
  id: key('id').primaryKey(), sessionKey: key('session_key').notNull(), createdAt: time('created_at').notNull().default(now),
})

export const chatMessages = mysqlTable('chat_messages', {
  id: key('id').primaryKey(), conversationId: key('conversation_id').notNull(), role: text('role').notNull(),
  content: longtext('content').notNull(), createdAt: time('created_at').notNull().default(now),
})

export const posts = mysqlTable('posts', {
  id: key('id').primaryKey(), slug: key('slug').notNull().unique(), title: text('title').notNull(), excerpt: text('excerpt').notNull().default(''),
  content: longtext('content').notNull().default(''), featuredImage: text('featured_image').notNull().default(''), author: text('author').notNull().default('UNCON'),
  category: text('category').notNull().default('Latest'), tags: json<string[]>('tags').notNull().default([]),
  status: key('status').notNull().default('draft'), publishedAt: time('published_at'),
  userId: key('user_id').notNull().default('system'), createdAt: time('created_at').notNull().default(now),
  updatedAt: time('updated_at').notNull().default(now),
}, (t) => [index('posts_status_published_idx').on(t.status, t.publishedAt)])

export const media = mysqlTable('media', {
  id: key('id').primaryKey(), filename: text('filename').notNull(), mime: text('mime').notNull(), size: int('size').notNull(),
  data: longblob('data').notNull(), alt: text('alt').notNull().default(''), createdAt: time('created_at').notNull().default(now),
})

export const projectProposals = mysqlTable('project_proposals', {
  id: key('id').primaryKey(), name: text('name').notNull(), email: key('email').notNull(), phone: text('phone').notNull().default(''),
  organization: text('organization').notNull().default(''), location: text('location').notNull().default(''), title: text('title').notNull(),
  category: text('category').notNull().default('Other'), summary: text('summary').notNull(), description: longtext('description').notNull(),
  beneficiaries: text('beneficiaries').notNull().default(''), budget: text('budget').notNull().default(''), timeline: text('timeline').notNull().default(''),
  status: key('status').notNull().default('new'), createdAt: time('created_at').notNull().default(now),
})

export const aiRecommendations = mysqlTable('ai_recommendations', {
  id: key('id').primaryKey(), model: text('model').notNull().default(''), report: json<Record<string, unknown>>('report').notNull().default({}),
  sources: json<{ title: string; url: string }[]>('sources').notNull().default([]), inputCounts: json<Record<string, number>>('input_counts').notNull().default({}),
  createdAt: time('created_at').notNull().default(now),
})
