'use client'

import { useState } from 'react'
import { Check, LoaderCircle } from 'lucide-react'
import { proposalCategories } from '@/lib/proposal-categories'

export function ProposalForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setState('sending'); setError('')
    try {
      const response = await fetch('/api/proposals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) })
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error || 'Unable to send your proposal.') }
      form.reset(); setState('sent')
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to send your proposal.'); setState('error') }
  }
  if (state === 'sent') return <div className="form proposal-thanks" role="status"><span className="proposal-check"><Check size={30} aria-hidden="true" /></span><h2>Thank you for your proposal</h2><p>Our team has received it and will review it carefully. If we need more details, we will contact you by email.</p><button className="btn btn-outline" type="button" onClick={() => setState('idle')}>Submit another proposal</button></div>
  return <form className="form proposal-form" onSubmit={handleSubmit}>
    <fieldset><legend>About you</legend>
      <div className="form-pair"><label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label><label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label></div>
      <div className="form-pair"><label>Phone or WhatsApp <small>(optional)</small><input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label><label>Organization <small>(optional)</small><input name="organization" maxLength={120} /></label></div>
    </fieldset>
    <fieldset><legend>Your project</legend>
      <label>Project title<input name="title" required minLength={5} maxLength={140} placeholder="e.g. Library and reading corner for a village school" /></label>
      <div className="form-pair"><label>Focus area<select name="category" defaultValue={proposalCategories[0]}>{proposalCategories.map((c) => <option key={c}>{c}</option>)}</select></label><label>Where will it happen?<input name="location" maxLength={160} placeholder="Village / district, Nepal" /></label></div>
      <label>Short summary<textarea name="summary" rows={3} required minLength={20} maxLength={500} placeholder="Describe the idea in a few sentences." /></label>
      <label>Your vision in detail<textarea name="description" rows={8} required minLength={50} maxLength={6000} placeholder="What problem will it solve? What will you do? How will you know it worked?" /></label>
      <label>Who will benefit? <small>(optional)</small><input name="beneficiaries" maxLength={600} placeholder="e.g. 120 students and their families" /></label>
      <div className="form-pair"><label>Estimated budget <small>(optional)</small><input name="budget" maxLength={120} placeholder="e.g. USD 3,000" /></label><label>Expected timeline <small>(optional)</small><input name="timeline" maxLength={120} placeholder="e.g. 6 months" /></label></div>
    </fieldset>
    <input className="honeypot" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    <div><button className="btn btn-blue" type="submit" disabled={state === 'sending'}>{state === 'sending' ? <><LoaderCircle size={16} className="spin" /> Sending…</> : 'Submit proposal'}</button></div>
    <p className={`form-status ${state === 'error' ? 'err' : ''}`} role="status" aria-live="polite" style={{ margin: 0 }}>{state === 'error' ? error : ''}</p>
  </form>
}
