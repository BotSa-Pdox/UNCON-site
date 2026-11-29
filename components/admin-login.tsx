'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'

export function AdminLogin({ allowedEmail, accountExists }: { allowedEmail: string; accountExists: boolean }) {
  const router = useRouter()
  const [setup, setSetup] = useState(!accountExists)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget).entries())
    const email = String(values.email || '').trim().toLowerCase()
    const password = String(values.password || '')
    if (email !== allowedEmail.trim().toLowerCase()) { setMessage('Please use the administrator email address configured for this site.'); return }
    setBusy(true); setMessage('')
    try {
      if (setup) {
        const response = await fetch('/api/auth/sign-up/email', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-setup-token': String(values.setupToken || '') }, body: JSON.stringify({ name: String(values.name || 'UNCON Administrator'), email, password }) })
        if (!response.ok) throw new Error('Account setup could not be completed. Check the setup token or sign in instead.')
      } else {
        const result = await authClient.signIn.email({ email, password })
        if (result.error) throw new Error('Unable to sign in with those credentials.')
      }
      router.push('/admin'); router.refresh()
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to continue. Please try again.') }
    finally { setBusy(false) }
  }
  return <><form onSubmit={submit}>
    {setup && <label>Your name<input name="name" required autoComplete="name" maxLength={100} /></label>}
    <label>Administrator email<input name="email" type="email" required autoComplete="username" defaultValue={allowedEmail} readOnly /></label>
    <label>Password<input name="password" type="password" required minLength={12} maxLength={128} autoComplete={setup ? 'new-password' : 'current-password'} /></label>
    {setup && <label>One-time setup token<input name="setupToken" type="password" required autoComplete="off" /></label>}
    <button type="submit" disabled={busy || !allowedEmail}>{busy ? 'Please wait…' : setup ? 'Create administrator account' : 'Sign in securely'}</button>
  </form>{message && <p role="alert" className="admin-notice">{message}</p>}
    <p className="admin-help">{setup ? 'This one-time step is limited to the configured administrator email and setup token.' : 'Your account has administrator-only access.'}</p>
    <button type="button" className="admin-button secondary" style={{ marginTop: 12, width: '100%' }} onClick={() => { setSetup((value) => !value); setMessage('') }}>{setup ? 'Already have an account? Sign in' : 'Set up the first administrator'}</button>
  </>
}
