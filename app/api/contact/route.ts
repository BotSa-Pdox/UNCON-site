import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { contactSubmissions } from '@/lib/db/schema'
import { enforceRateLimit } from '@/lib/rate-limit'

export async function POST(request: Request) {
  try {
    if (!await enforceRateLimit(request, 'contact', 4, 600)) return NextResponse.json({ error: 'Please wait before sending another message.' }, { status: 429 })
    const body = await request.json()
    if (typeof body.website === 'string' && body.website.trim()) return NextResponse.json({ ok: true })
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 120) : ''
    const message = typeof body.message === 'string' ? body.message.trim() : ''
    if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || message.length < 10 || message.length > 4000) {
      return NextResponse.json({ error: 'Please review the fields and try again.' }, { status: 400 })
    }
    await db.insert(contactSubmissions).values({ id: randomUUID(), name, email, subject, message })
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch { return NextResponse.json({ error: 'We could not save your message. Please try again.' }, { status: 500 }) }
}
