'use client'

import { useState } from 'react'
import { ArrowUpRight, Check, LoaderCircle } from 'lucide-react'

export function ContactForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())
    setState('sending')
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) })
      if (!response.ok) throw new Error('Unable to submit')
      form.reset()
      setState('sent')
    } catch { setState('error') }
  }
  return <form className="contact-form" onSubmit={handleSubmit}>
    <div className="form-pair"><label>Your name<input name="name" autoComplete="name" required maxLength={100} placeholder="Name" /></label><label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.org" /></label></div>
    <label>What would you like to talk about?<select name="subject" defaultValue="Partnership"><option>Partnership</option><option>Community work</option><option>Volunteering</option><option>Something else</option></select></label>
    <label>Your message<textarea name="message" rows={5} required minLength={10} maxLength={4000} placeholder="Tell us a little about what brings you here…" /></label>
    <div className="form-submit"><button type="submit" disabled={state === 'sending'}>{state === 'sending' ? <><LoaderCircle size={16} className="spin" /> Sending</> : state === 'sent' ? <><Check size={16} /> Message sent</> : <>Send message <ArrowUpRight size={16} /></>}</button><span role="status" aria-live="polite">{state === 'sent' ? 'Thanks for reaching out. Your message has been received.' : state === 'error' ? 'We couldn’t send your message. Please try again shortly.' : 'We’ll only use your details to respond to this message.'}</span></div>
    <input className="honeypot" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
  </form>
}
