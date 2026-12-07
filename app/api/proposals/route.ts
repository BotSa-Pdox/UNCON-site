import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { projectProposals } from '@/lib/db/schema'
import { enforceRateLimit } from '@/lib/rate-limit'
import { esc, sendMail } from '@/lib/mailer'
import { proposalCategories } from '@/lib/proposal-categories'

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function POST(request: Request) {
  try {
    if (!await enforceRateLimit(request, 'proposal', 3, 3600)) return NextResponse.json({ error: 'You have sent several proposals recently. Please try again later.' }, { status: 429 })
    const b = await request.json()
    if (typeof b.website === 'string' && b.website.trim()) return NextResponse.json({ ok: true })
    const p = {
      name: str(b.name, 100), email: str(b.email, 254).toLowerCase(), phone: str(b.phone, 40), organization: str(b.organization, 120), location: str(b.location, 160),
      title: str(b.title, 140), category: proposalCategories.includes(b.category) ? b.category : 'Other', summary: str(b.summary, 500),
      description: str(b.description, 6000), beneficiaries: str(b.beneficiaries, 600), budget: str(b.budget, 120), timeline: str(b.timeline, 120),
    }
    if (p.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) || p.title.length < 5 || p.summary.length < 20 || p.description.length < 50) {
      return NextResponse.json({ error: 'Please review the highlighted fields and try again.' }, { status: 400 })
    }
    const id = randomUUID()
    await db.insert(projectProposals).values({ id, ...p })

    const rows: [string, string][] = [['Title', p.title], ['Category', p.category], ['Submitted by', `${p.name} <${p.email}>`], ['Phone', p.phone], ['Organization', p.organization], ['Project location', p.location], ['Summary', p.summary], ['Full proposal', p.description], ['Who benefits', p.beneficiaries], ['Estimated budget', p.budget], ['Timeline', p.timeline]]
    const filled = rows.filter(([, v]) => v)
    const site = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || ''
    const link = site ? `${site.replace(/\/$/, '')}/admin/proposals` : '/admin/proposals'
    await sendMail({
      to: [(process.env.PROPOSAL_NOTIFY_EMAIL || 'sangambot360@gmail.com').trim()],
      replyTo: p.email,
      subject: `New project proposal: ${p.title}`,
      text: `A new project proposal was submitted on the UNCON website.\n\n${filled.map(([k, v]) => `${k}: ${v}`).join('\n\n')}\n\nReview it in the admin panel: ${link}`,
      html: `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#1E293B"><h2 style="margin:0 0 4px">New project proposal</h2><p style="margin:0 0 18px;color:#5B6577">Submitted on the UNCON website</p><table style="width:100%;border-collapse:collapse">${filled.map(([k, v]) => `<tr><td style="padding:10px 12px;border-bottom:1px solid #E6E1D8;width:150px;vertical-align:top;font-weight:700">${esc(k)}</td><td style="padding:10px 12px;border-bottom:1px solid #E6E1D8;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}</table><p style="margin-top:22px"><a href="${esc(link)}" style="background:#2563EB;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:700">Open in admin panel</a></p></div>`,
    })
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (error) { console.error(error); return NextResponse.json({ error: 'We could not save your proposal. Please try again.' }, { status: 500 }) }
}
