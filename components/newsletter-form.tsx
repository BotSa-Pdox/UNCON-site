'use client'

import { useState } from 'react'

export function NewsletterForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const email = String(new FormData(form).get('email') || '')
    setState('sending')
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Newsletter subscriber', email, subject: 'Newsletter sign-up', message: 'Please add this email address to the UNCON newsletter.' }) })
      if (!response.ok) throw new Error()
      form.reset(); setState('sent')
    } catch { setState('error') }
  }
  return <form className="newsletter" onSubmit={submit}>
    <label className="sr-only" htmlFor="newsletter-email">Email address</label>
    <input id="newsletter-email" name="email" type="email" required maxLength={254} placeholder="Your email address" autoComplete="email" />
    <button className="btn btn-red" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Sign up'}</button>
    <p role="status" style={{ flexBasis: '100%', margin: 0, fontSize: 14 }}>{state === 'sent' ? 'Thank you! You are signed up.' : state === 'error' ? 'Something went wrong. Please try again.' : ''}</p>
  </form>
}
