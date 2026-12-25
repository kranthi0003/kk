// Add a tool by adding one entry; it appears in the navbar Tools menu.
// `tagline` is its one line. `href` is optional: leave it empty until the tool
// is published and the row shows only its status.
// `cover` picks built-in icon artwork (src/components/ToolIcon.jsx); without it the icon uses `hue`.
export const tools = [
  {
    id: 'meeting-actions',
    name: 'Meeting Actions',
    tagline: 'Meeting notes that turn into tasks',
    status: 'In development',
    href: '',
    cover: 'meeting',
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
