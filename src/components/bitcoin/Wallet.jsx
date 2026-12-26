import React, { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { EPS, fill, list, qty } from '../../lib/btcLedger.mjs'
import { isAddress } from '../../lib/btcWallet'
import { Head, plural, useBook } from './kit'

const STATE = { live: 'Live', loading: 'Loading\u2026', stale: 'Last known', error: 'Offline' }

// The cold-storage wallet: what the blockchain says is in it, and its address.
// The code and the address both come from meta.wallet.address in the plan, and
// neither is shown unless that passes its own checksum.
export default function Wallet() {
  const { data, wallet, bk, qt, B, L } = useBook()
  const [copied, setCopied] = useState(false)
  const cfg = data.meta.wallet
  const a = cfg.address
  const right = isAddress(a)
  const known = Number.isFinite(wallet.units)
  const diff = known ? wallet.units - bk.cold : 0
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(a)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* the address is on the page to copy by hand */ }
  }
  return (
    <section className="kk-section" id="bp-wallet" aria-labelledby="bp-wallet-h">
      <div className="kk-wrap">
        <Head id="bp-wallet-h" label="Cold storage" title="Where it's kept" />
        <div className="kk-sheet bp-wallet">
          {right && <div className="bp-qr"><QRCodeSVG value={`bitcoin:${a}`} title="QR code for the wallet address" size={165} level="M" bgColor="#ffffff" fgColor="#0b0b0b" /></div>}
          <div className="bp-wallet-have">
            <p className="gc-mono bp-wallet-state"><span className={`kk-live ${wallet.status === 'live' ? 'is-on' : ''}`} style={wallet.status === 'live' ? undefined : { '--dot': 'var(--k-warn)' }} aria-hidden="true" />{STATE[wallet.status]}</p>
            <p className="bp-big">{known ? qty(wallet.units) : wallet.status === 'loading' ? '\u2026' : '\u2014'} <span className="bp-local">BTC</span></p>
            <p className="gc-quiet">
              {known ? `${B(wallet.units * qt.price)}, ${L(wallet.units * qt.local)}${wallet.n ? `, ${plural(wallet.n, 'transaction')}` : ''}`
                : wallet.status === 'loading' ? 'Reading the blockchain.' : "Couldn't reach the blockchain just now. It tries again every few minutes."}
            </p>
            {known && Math.abs(diff) < 5e-9 && <p className="bp-match is-up">Matches the ledger.</p>}
            {known && Math.abs(diff) >= 5e-9 && <p className="bp-match">The ledger has {qty(bk.cold)} here ({diff > 0 ? '+' : '\u2212'}{qty(Math.abs(diff))} on the chain). Log what moved to match.</p>}
            {bk.exch > EPS && <p className="gc-quiet">Another {qty(bk.exch)} BTC is on the exchange.</p>}
          </div>
          <div className="bp-wallet-at">
            <p className="kk-label">Address</p>
            {right ? (
              <>
                <p className="bp-address">{a}</p>
                <div className="bp-wallet-act">
                  <button type="button" className="btn-secondary" onClick={copy}>{copied ? 'Copied' : 'Copy the address'}</button>
                  {list(cfg.explorers).map((x) => <a key={x.label} className="kk-link" href={fill(x.url, { a })} target="_blank" rel="noopener noreferrer">{x.label}</a>)}
                </div>
              </>
            ) : <p className="bp-match">The saved address has a mistake in it, so it isn't shown here. Don't send anything to it until it's fixed.</p>}
            <p className="sr-only" role="status">{copied ? 'Address copied' : ''}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
