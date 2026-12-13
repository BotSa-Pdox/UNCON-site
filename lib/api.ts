import { and, eq, ne } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import type { AnyMySqlColumn, MySqlTable } from 'drizzle-orm/mysql-core'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { slugify } from '@/lib/slug'

export const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status })

/** CSRF defence: refuse browser requests that were started from another website. */
export async function sameOrigin(h: Headers) {
  const site = h.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') return false
  const origin = h.get('origin')
  if (!origin) return true
  const host = h.get('x-forwarded-host') || h.get('host')
  try { return new URL(origin).host === host } catch { return false }
}

export async function isAdmin() {
  if (!(await sameOrigin(await headers()))) return false
  const session = await auth.api.getSession({ headers: await headers() })
  const allowed = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return Boolean(session?.user && allowed && session.user.email.toLowerCase() === allowed)
}

/** Returns an error response when the caller is not the signed-in administrator, otherwise null. */
export async function requireAdminApi() {
  return (await isAdmin()) ? null : fail('Please sign in as the site administrator.', 401)
}

/** Public pages are cached; call this after any admin change so visitors see it immediately. */
export function revalidateSite() { revalidatePath('/', 'layout') }

export const cleanText = (value: unknown, max = 4000) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

export function cleanImage(value: unknown) {
  const input = cleanText(value, 2048)
  if (!input) return ''
  if (input.startsWith('/') && !input.startsWith('//')) return input
  try { return new URL(input).protocol === 'https:' ? input : '' } catch { return '' }
}

export function cleanList(value: unknown, maxItems = 30, maxLength = 300) {
  const items = Array.isArray(value) ? value : typeof value === 'string' ? value.split('\n') : []
  return items.map((item) => cleanText(item, maxLength)).filter(Boolean).slice(0, maxItems)
}

export function cleanDate(value: unknown) {
  if (typeof value !== 'string' || !value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** Make a slug unique within a table by appending -2, -3 … when needed. */
export async function uniqueSlug(table: MySqlTable, slugColumn: AnyMySqlColumn, idColumn: AnyMySqlColumn, input: string, fallback: string, excludeId?: string) {
  const base = slugify(input) || fallback
  for (let attempt = 1; attempt < 200; attempt++) {
    const candidate = attempt === 1 ? base : `${base}-${attempt}`
    const where = excludeId ? and(eq(slugColumn, candidate), ne(idColumn, excludeId)) : eq(slugColumn, candidate)
    const rows = await db.select({ id: idColumn }).from(table).where(where).limit(1)
    if (!rows.length) return candidate
  }
  return `${base}-${Date.now()}`
}
