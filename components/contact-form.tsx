'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, LoaderCircle } from 'lucide-react'

const interests: Record<string, string> = { volunteer: 'Volunteering', member: 'Become a member', support: 'Support / donate', partner: 'Partnership' }
const options = ['Partnership', 'Volunteering', 'Become a member', 'Support / donate', 'Community work', 'Something else']

export function ContactForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')
  const select = useRef<HTMLSelectElement>(null)
  useEffect(() => { const interest = new URLSearchParams(location.search).get('interest'); if (interest && interests[interest] && select.current) select.current.value = interests[interest] }, [])
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setState('sending'); setError('')
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) })
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error || 'Unable to send your message.') }
      form.reset(); setState('sent')
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to send your message.'); setState('error') }
  }
  return <form className="form" onSubmit={handleSubmit}>
    <div className="form-pair"><label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label><label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label></div>
    <label>What would you like to talk about?<select name="subject" ref={select} defaultValue="Partnership">{options.map((o) => <option key={o}>{o}</option>)}</select></label>
    <label>Your message<textarea name="message" rows={5} required minLength={10} maxLength={4000} placeholder="Tell us a little about what brings you here…" /></label>
    <input className="honeypot" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    <div><button className="btn btn-blue" type="submit" disabled={state === 'sending'}>{state === 'sending' ? <><LoaderCircle size={16} className="spin" /> Sending…</> : state === 'sent' ? <><Check size={16} /> Message sent</> : 'Send message'}</button></div>
    <p className={`form-status ${state === 'sent' ? 'ok' : state === 'error' ? 'err' : ''}`} role="status" aria-live="polite" style={{ margin: 0 }}>{state === 'sent' ? 'Thank you! Your message has been received.' : state === 'error' ? error : ''}</p>
  </form>
}
