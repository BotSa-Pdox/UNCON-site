'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, MessageCircle, X } from 'lucide-react'

type ChatLine = { role: 'user' | 'assistant'; content: string; sources?: Array<{ title: string; sourceUrl: string }> }

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [lines, setLines] = useState<ChatLine[]>([])
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = input.trim()
    if (!message || pending || message.length > 1000) return
    setInput('')
    setError('')
    setLines((current) => [...current, { role: 'user', content: message }])
    setPending(true)
    try {
      const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Please try again later.')
      setLines((current) => [...current, { role: 'assistant', content: data.text, sources: data.sources }])
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Please try again later.') }
    finally { setPending(false) }
  }
  return <div className="chat-widget">
    {open && <section className="chat-panel" aria-label="UNCON Guide"><header><div><span className="chat-presence" /><strong>UNCON Guide</strong><small>Questions about our work?</small></div><button type="button" className="chat-close" aria-label="Close chat" onClick={() => setOpen(false)}><X size={19} /></button></header><div className="chat-messages" aria-live="polite">
      {!lines.length && <div className="chat-welcome"><span className="chat-welcome-icon"><MessageCircle size={19} /></span><h2>How can we help?</h2><p>Ask about our work, communities or ways to get involved.</p></div>}
      {lines.map((line, index) => <div key={`${index}-${line.role}`} className={`chat-line ${line.role}`}><p>{line.content}</p>{line.sources?.length ? <div className="chat-sources">Sources: {line.sources.map((source) => source.sourceUrl?.startsWith('http') ? <a href={source.sourceUrl} target="_blank" rel="noreferrer" key={source.title}>{source.title}</a> : <span key={source.title}>{source.title}</span>)}</div> : null}</div>)}
      {pending && <p className="chat-typing" aria-label="Assistant is responding"><span /><span /><span /></p>}{error && <p className="chat-error" role="alert">{error}</p>}
    </div><form onSubmit={send} className="chat-composer"><label className="sr-only" htmlFor="chat-input">Ask the UNCON Guide</label><input id="chat-input" value={input} onChange={(event) => setInput(event.target.value)} maxLength={1000} placeholder="Write a message…" disabled={pending} /><button type="submit" aria-label="Send message" disabled={pending || !input.trim()}><ArrowUp size={17} /></button></form><p className="chat-note">Answers are based on information provided by UNCON.</p></section>}
    <button type="button" className="chat-launcher" aria-expanded={open} aria-label={open ? 'Close UNCON Guide' : 'Open UNCON Guide'} onClick={() => setOpen((value) => !value)}>{open ? <X size={21} /> : <><MessageCircle size={20} /><span>Ask us anything</span><ArrowDown size={14} /></>}</button>
  </div>
}
