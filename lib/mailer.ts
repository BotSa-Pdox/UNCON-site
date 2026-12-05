/** Sends e-mail through Resend's HTTP API (no extra package). Never throws: returns false when sending is not possible. */
export const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)

export async function sendMail({ to, subject, html, text, replyTo }: { to: string[]; subject: string; html: string; text: string; replyTo?: string }) {
  const key = process.env.RESEND_API_KEY
  if (!key) { console.warn('RESEND_API_KEY is not set; e-mail not sent.'); return false }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM || 'UNCON Website <onboarding@resend.dev>', to, subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    })
    if (!res.ok) console.error('Resend rejected the e-mail:', res.status, await res.text().catch(() => ''))
    return res.ok
  } catch (error) { console.error('E-mail could not be sent:', error); return false }
}
