import React, { useId } from 'react'

// Small shared pieces for the gold album (#/gold).

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export const rupees = (n) => money.format(Math.round(n)).replace('-', '\u2212')
export const signed = (n) => (Math.round(n) > 0 ? '+' : '') + rupees(n)
export const percent = (n) => `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${Math.abs(n).toFixed(1)}%`
export const coinsWord = (n) => `${n} coin${n === 1 ? '' : 's'}`

export const fmtDay = (key, opts) => new Date(`${key}T00:00:00Z`)
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC', ...opts })
export const fmtTime = (at) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

export const fmtWhen = (at) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export const HALLMARK = { 22: '916', 24: '999' }

// 22K or 24K.
export function Purity({ value, onChange, label = 'Purity' }) {
  const name = useId()
  return (
    <fieldset className="gc-field">
      <legend>{label}</legend>
      <div className="gc-seg">
        {[22, 24].map((k) => (
          <label key={k}>
            <input type="radio" name={name} value={k} checked={value === k} onChange={() => onChange(k)} />
            <span>{k}K<small>{HALLMARK[k]}</small></span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Field({ label, hint, warn, children }) {
  const id = useId()
  const note = hint || warn
  return (
    <div className="gc-field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': note ? `${id}-hint` : undefined })}
      {note && <p id={`${id}-hint`} className={warn ? 'gc-hint is-warn' : 'gc-hint'}>{warn || hint}</p>}
    </div>
  )
}

const Icon = ({ children }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
export const LockIcon = () => <Icon><rect x="5" y="11" width="14" height="9.5" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Icon>
export const CloseIcon = () => <Icon><path d="M18 6 6 18M6 6l12 12" /></Icon>
export const BackIcon = () => <Icon><path d="m15 5-7 7 7 7" /></Icon>
export const NextIcon = () => <Icon><path d="m9 5 7 7-7 7" /></Icon>
export const DownIcon = () => <Icon><path d="M12 5v14M6 13l6 6 6-6" /></Icon>
export const SoundIcon = ({ on }) => <Icon><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />{on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}</Icon>
