// Add a tool by adding one entry. `tagline` is the short line shown in the
// hero strip; `line` is the longer card text. `href` is optional: leave it empty and its
// icon shows a card with the status; fill it in and the icon becomes a link
// (on touch, the first tap shows the card and a second tap opens it).
// `cover` picks built-in icon artwork; without it the icon uses `hue`.
export const tools = [
  {
    id: 'meeting-actions',
    name: 'Meeting Actions',
    tagline: 'Meeting notes that turn into tasks',
    line: 'Meeting notes that turn into tasks. Recorded on your computer, no bot in the call.',
    status: 'In development',
    href: '',
    cover: 'meeting',
  },
  {
    id: 'model-tracker',
    name: 'Model Tracker',
    tagline: 'AI model ranks and prices',
    line: 'AI model ranks and prices, fetched fresh from OpenRouter.',
    status: 'Live',
    href: '#/models',
    cover: 'ranks',
  },
]
