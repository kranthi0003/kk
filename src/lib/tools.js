// Add a tool by adding one entry; it appears in the navbar Tools menu.
// `tagline` is its one line. `href` is optional: leave it empty until there is a
// page to open and the row shows only its status. Other sites open in a new tab.
// `cover` picks built-in icon artwork (src/components/ToolIcon.jsx); without it the icon uses `hue`.
export const tools = [
  {
    id: 'meeteor',
    name: 'Meeteor',
    tagline: 'Meeting notes that turn into tasks',
    status: 'Coming soon',
    href: 'https://meeteor.dev',
    cover: 'meeteor',
  },
  {
    id: 'saynomore',
    name: 'Say No More',
    tagline: 'Find the subscriptions you forgot',
    status: 'Live',
    href: 'https://saynomore.app',
    cover: 'saynomore',
  },
  {
    id: 'model-tracker',
    name: 'Model Tracker',
    tagline: 'AI model ranks and prices',
    status: 'Live',
    href: '#/models',
    cover: 'ranks',
  },
]
