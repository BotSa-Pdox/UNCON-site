import { boolean, customType, index, integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' })

export const authUser = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const authSession = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId').notNull().references(() => authUser.id, { onDelete: 'cascade' }),
})

export const authAccount = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId').notNull().references(() => authUser.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const authVerification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

export const projects = pgTable('projects', {
  id: text('id').primaryKey(), slug: text('slug').notNull().unique(), title: text('title').notNull(),
  excerpt: text('excerpt').notNull(), description: text('description').notNull(), category: text('category').notNull(),
  status: text('status').notNull().default('active'), location: text('location').notNull(), imageUrl: text('image_url').notNull().default(''),
  impact: jsonb('impact').$type<string[]>().notNull().default([]), published: boolean('published').notNull().default(true),
  gallery: jsonb('gallery').$type<string[]>().notNull().default([]), objectives: jsonb('objectives').$type<string[]>().notNull().default([]),
  activities: jsonb('activities').$type<string[]>().notNull().default([]), duration: text('duration').notNull().default(''),
  relatedPosts: jsonb('related_posts').$type<string[]>().notNull().default([]),
  userId: text('user_id').notNull().default('system'), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const communities = pgTable('communities', {
  id: text('id').primaryKey(), slug: text('slug').notNull().unique(), name: text('name').notNull(), location: text('location').notNull(),
  summary: text('summary').notNull(), imageUrl: text('image_url').notNull().default(''),
  projectSlugs: jsonb('project_slugs').$type<string[]>().notNull().default([]), published: boolean('published').notNull().default(true),
  userId: text('user_id').notNull().default('system'), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const galleryImages = pgTable('gallery_images', {
  id: text('id').primaryKey(), title: text('title').notNull(), category: text('category').notNull(), imageUrl: text('image_url').notNull(),
  altText: text('alt_text').notNull(), location: text('location').notNull().default(''), published: boolean('published').notNull().default(true),
  userId: text('user_id').notNull().default('system'), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const teamMembers = pgTable('team_members', {
  id: text('id').primaryKey(), name: text('name').notNull(), role: text('role').notNull(), bio: text('bio').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''), sortOrder: integer('sort_order').notNull().default(0),
  published: boolean('published').notNull().default(true), userId: text('user_id').notNull().default('system'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const siteContent = pgTable('site_content', {
  id: text('id').primaryKey(), section: text('section').notNull().unique(), content: jsonb('content').$type<Record<string, unknown>>().notNull().default({}),
  userId: text('user_id').notNull().default('system'), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const contactSubmissions = pgTable('contact_submissions', {
  id: text('id').primaryKey(), name: text('name').notNull(), email: text('email').notNull(), subject: text('subject').notNull().default(''),
  message: text('message').notNull(), status: text('status').notNull().default('new'), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const knowledgeEntries = pgTable('knowledge_entries', {
  id: text('id').primaryKey(), title: text('title').notNull(), sourceType: text('source_type').notNull().default('text'),
  sourceUrl: text('source_url').notNull().default(''), content: text('content').notNull(), chunks: jsonb('chunks').$type<string[]>().notNull().default([]),
  embeddings: jsonb('embeddings').$type<number[][]>().notNull().default([]), enabled: boolean('enabled').notNull().default(true),
  userId: text('user_id').notNull().default('system'), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const chatSettings = pgTable('chat_settings', {
  id: text('id').primaryKey().default('default'), botName: text('bot_name').notNull().default('UNCON Guide'),
  welcomeMessage: text('welcome_message').notNull().default('Hi, I’m here to help you learn about UNCON.'),
  systemPrompt: text('system_prompt').notNull().default('Answer visitors using only the supplied UNCON knowledge base.'),
  enabled: boolean('enabled').notNull().default(true), userId: text('user_id').notNull().default('system'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const chatRateLimits = pgTable('chat_rate_limits', {
  key: text('key').primaryKey(), windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
  requestCount: integer('request_count').notNull().default(0),
})

export const chatConversations = pgTable('chat_conversations', {
  id: text('id').primaryKey(), sessionKey: text('session_key').notNull(), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const chatMessages = pgTable('chat_messages', {
  id: text('id').primaryKey(), conversationId: text('conversation_id').notNull(), role: text('role').notNull(),
  content: text('content').notNull(), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const posts = pgTable('posts', {
  id: text('id').primaryKey(), slug: text('slug').notNull().unique(), title: text('title').notNull(), excerpt: text('excerpt').notNull().default(''),
  content: text('content').notNull().default(''), featuredImage: text('featured_image').notNull().default(''), author: text('author').notNull().default('UNCON'),
  category: text('category').notNull().default('Latest'), tags: jsonb('tags').$type<string[]>().notNull().default([]),
  status: text('status').notNull().default('draft'), publishedAt: timestamp('published_at', { withTimezone: true }),
  userId: text('user_id').notNull().default('system'), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('posts_status_published_idx').on(t.status, t.publishedAt)])

export const media = pgTable('media', {
  id: text('id').primaryKey(), filename: text('filename').notNull(), mime: text('mime').notNull(), size: integer('size').notNull(),
  data: bytea('data').notNull(), alt: text('alt').notNull().default(''), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const projectProposals = pgTable('project_proposals', {
  id: text('id').primaryKey(), name: text('name').notNull(), email: text('email').notNull(), phone: text('phone').notNull().default(''),
  organization: text('organization').notNull().default(''), location: text('location').notNull().default(''), title: text('title').notNull(),
  category: text('category').notNull().default('Other'), summary: text('summary').notNull(), description: text('description').notNull(),
  beneficiaries: text('beneficiaries').notNull().default(''), budget: text('budget').notNull().default(''), timeline: text('timeline').notNull().default(''),
  status: text('status').notNull().default('new'), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const aiRecommendations = pgTable('ai_recommendations', {
  id: text('id').primaryKey(), model: text('model').notNull().default(''), report: jsonb('report').$type<Record<string, unknown>>().notNull().default({}),
  sources: jsonb('sources').$type<{ title: string; url: string }[]>().notNull().default([]), inputCounts: jsonb('input_counts').$type<Record<string, number>>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
