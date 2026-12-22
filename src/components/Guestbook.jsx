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

const COLORS = ['bg-blue-500/20 text-blue-400', 'bg-violet-500/20 text-violet-400', 'bg-green-500/20 text-green-400', 'bg-amber-500/20 text-amber-400', 'bg-rose-500/20 text-rose-400', 'bg-cyan-500/20 text-cyan-400']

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
    <section id="guestbook" className="py-16 md:py-20 px-6">
      <div className="max-w-2xl mx-auto">
        <div className="reveal text-center mb-10">
          <p className="font-mono text-xs text-accent uppercase tracking-[0.2em] mb-2">~/guestbook</p>
          <h2 className="font-heading font-medium text-3xl sm:text-4xl"><Words>Leave a Note</Words></h2>
          <p className="text-muted-foreground text-sm mt-2"><Words>Say hi, drop feedback, or just leave your mark.</Words></p>
        </div>

        {/* Form */}
        <form ref={formRef} onSubmit={handleSubmit} className="reveal bg-card p-4 mb-6 pr-tint-violet">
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
          <div className="flex gap-3 mb-3">
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your name"
              maxLength={50}
              className="flex-1 bg-background border border-border/50 rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-accent/50 transition-colors"
              required
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Leave a message..."
              maxLength={280}
              className="flex-1 bg-background border border-border/50 rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-accent/50 transition-colors"
              required
            />
            <button
              type="submit"
              disabled={sending || !name.trim() || !message.trim()}
              className="px-4 py-2 rounded-lg bg-foreground text-background text-sm font-medium hover:opacity-90 disabled:opacity-30 transition-all flex-shrink-0"
            >
              {sending ? '…' : 'Post'}
            </button>
          </div>
          {error && <p className="text-red-500 text-xs mt-2">{error}</p>}
        </form>

        {/* Entries */}
        <div className="reveal space-y-3">
          {entries.length === 0 && (
            <p className="text-center text-muted-foreground text-sm py-8">No messages yet. Be the first!</p>
          )}
          {visibleEntries.map((entry, i) => {
            const tints = ['pr-tint-violet', 'pr-tint-magenta', 'pr-tint-coral']
            return (
            <div key={entry.id} className={`flex items-start gap-3 bg-card px-4 py-3 ${tints[i % 3]}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-semibold flex-shrink-0 ${COLORS[i % COLORS.length]}`}>
                {getInitials(entry.name)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">{entry.name}</span>
                  <span className="text-[11px] text-muted-foreground font-mono">{timeAgo(entry.created_at)}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-0.5 break-words">{entry.message}</p>
              </div>
            </div>
            )
          })}
          {entries.length > 6 && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setShowAll(v => !v)}
                className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                {showAll ? 'Show fewer notes' : `Show ${entries.length - 6} more notes`}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
