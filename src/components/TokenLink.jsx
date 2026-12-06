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
      className="inline-flex flex-shrink-0 items-center gap-1.5 h-8 px-3 rounded-full whitespace-nowrap border border-emerald-600/30 bg-emerald-500/10 text-emerald-800 transition-colors hover:bg-emerald-500/20 dark:border-emerald-400/30 dark:text-emerald-300"
    >
      <span className="text-[13px] leading-none max-[359px]:hidden" aria-hidden="true">🪙</span>
      <span className="text-[12px] font-semibold leading-none">BUY $ALMOST</span>
      <span className="sr-only">, opens pump.fun in a new tab</span>
    </a>
  )
}
