import React, { useState, useEffect, useRef } from 'react'
import supabase from '../lib/supabase'
import Words from './Words'

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 2592000) return `${Math.floor(s / 86400)}d ago`
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function getInitials(name) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

export default function Guestbook() {
  const [entries, setEntries] = useState([])
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [showAll, setShowAll] = useState(false)
  const formRef = useRef()

  useEffect(() => {
    fetchEntries()
  }, [])

  const fetchEntries = async () => {
    const { data } = await supabase
      .from('guestbook')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)
    if (data) {
      // Collapse identical repeat submissions so spam duplicates do not clutter the list.
      const seen = new Set()
      const unique = data.filter(item => {
        const key = `${String(item.name || '').trim().toLowerCase()}|${String(item.message || '').trim().toLowerCase()}`
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      setEntries(unique)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (honeypot.trim()) { setMessage(''); return }
    const n = name.trim()
    const m = message.trim()
    if (!n || !m) return

    if (m.length > 280) { setError('Keep it under 280 chars'); return }

    setSending(true)
    setError('')

    const { error: err } = await supabase.from('guestbook').insert({ name: n, message: m })
    if (err) {
      setError('Failed to post. Try again.')
      setSending(false)
      return
    }

    setMessage('')
    setSending(false)
    fetchEntries()
  }

  const visibleEntries = showAll ? entries : entries.slice(0, 6)

  return (
    <section id="guestbook" className="kk-section">
      <div className="kk-wrap">
        <div className="kk-head reveal">
          <p className="kk-label is-path">~/guestbook</p>
          <h2 className="kk-h2"><Words>Leave a Note</Words></h2>
          <p><Words>Say hi, drop feedback, or just leave your mark.</Words></p>
        </div>

        <div className="kk-column">
          <form ref={formRef} onSubmit={handleSubmit} className="kk-sheet kk-note-form reveal">
            <input
              type="text"
              name="website"
              value={honeypot}
              onChange={e => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your name"
              aria-label="Your name"
              maxLength={50}
              className="kk-field is-row"
              required
            />
            <input
              type="text"
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Leave a message..."
              aria-label="Leave a message"
              maxLength={280}
              className="kk-field"
              required
            />
            <button type="submit" disabled={sending || !name.trim() || !message.trim()} className="btn-primary">
              {sending ? '…' : 'Post'}
            </button>
            {error && <p role="alert">{error}</p>}
          </form>

          {entries.length === 0 && (
            <p className="py-10 text-center" style={{ color: 'var(--k-text)' }}>No messages yet. Be the first!</p>
          )}
          {entries.length > 0 && (
            <ul className="kk-sheet kk-notes reveal">
              {visibleEntries.map((entry, i) => (
                <li key={entry.id}>
                  <span className="kk-cert-tag" style={{ '--tint': `var(--chart-${(i % 3) + 1})` }} aria-hidden="true">{getInitials(entry.name)}</span>
                  <div className="min-w-0">
                    <p><b>{entry.name}</b><time>{timeAgo(entry.created_at)}</time></p>
                    <p>{entry.message}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {entries.length > 6 && (
            <div className="kk-btns justify-center">
              <button type="button" onClick={() => setShowAll(v => !v)} className="btn-outline">
                {showAll ? 'Show fewer notes' : `Show ${entries.length - 6} more notes`}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
