// Bitcoin address summary from CORS-friendly Esplora APIs.
//
// The BTC widgets previously fetched blockchain.info/rawaddr, which began
// returning HTTP 429 "Rate limited" with no CORS header. That made the fetch
// throw, and both widgets silently fell back to stale hardcoded numbers (e.g.
// "8 transactions" and a too-low balance). mempool.space and blockstream.info
// share the Esplora API, are reliable, and send `access-control-allow-origin: *`.
//
// Returns sats-denominated fields matching the shape the widgets already read:
// { final_balance, total_received, total_sent, n_tx, utxos }.
const SOURCES = [
  (a) => `https://mempool.space/api/address/${a}`,
  (a) => `https://blockstream.info/api/address/${a}`,
]

export async function fetchBtcWallet(addr) {
  let lastErr
  for (const build of SOURCES) {
    try {
      const r = await fetch(build(addr), { cache: 'no-store' })
      if (!r.ok) throw new Error(`status ${r.status}`)
      const d = await r.json()
      const c = d.chain_stats || {}
      const m = d.mempool_stats || {}
      const received = (c.funded_txo_sum || 0) + (m.funded_txo_sum || 0)
      const sent = (c.spent_txo_sum || 0) + (m.spent_txo_sum || 0)
      return {
        final_balance: received - sent,
        total_received: received,
        total_sent: sent,
        n_tx: (c.tx_count || 0) + (m.tx_count || 0),
        utxos: Math.max(0, (c.funded_txo_count || 0) - (c.spent_txo_count || 0)),
      }
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr || new Error('all BTC sources failed')
}

// Every bc1 address ends in a checksum of itself (bech32, BIP 173 and 350), so
// a mistyped letter shows. Money sent to a wrong address is gone for good.
export function isAddress(address) {
  const data = [...String(address).replace(/^bc1/, '')].map((c) => 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'.indexOf(c))
  if (!/^bc1/.test(address) || data.length < 11 || data.includes(-1)) return false
  const sum = [3, 3, 0, 2, 3, ...data].reduce((acc, v) => [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3]
    .reduce((n, g, i) => ((acc >>> (25 + i)) & 1 ? n ^ g : n), ((acc & 0x1ffffff) << 5) ^ v), 1)
  return sum === (data[0] === 0 ? 1 : 0x2bc830a3)
}
