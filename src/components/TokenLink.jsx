import React from 'react'

// The navbar's BUY $ALMOST button: the $ALMOST memecoin's page on pump.fun,
// opened in a new tab.
const COIN_URL = 'https://pump.fun/coin/HcW9Yirf6SnVsKVNUWDZaXQJG2MDuxWjFgoWHRXzpump'

export default function TokenLink() {
  return (
    <a
      href={COIN_URL}
      target="_blank"
      rel="noopener noreferrer"
      title="Buy $ALMOST on pump.fun"
      className="kk-ctl flex-shrink-0"
    >
      <span className="text-[14px] leading-none max-[359px]:hidden" aria-hidden="true">🪙</span>
      <span>BUY $ALMOST</span>
      <span className="sr-only">, opens pump.fun in a new tab</span>
    </a>
  )
}
