<div align="center">

# 🌌 kranthikiran.com

**A 3D interactive portfolio that turns my life into a solar system — plus a whole arcade of experiments, tools, and easter eggs.**

[![Live Site](https://img.shields.io/badge/live-kranthikiran.com-fbbf24?style=for-the-badge&logo=vercel&logoColor=white)](https://kranthikiran.com)
[![Stars](https://img.shields.io/github/stars/kranthi0003/kk?style=for-the-badge&color=8b5cf6)](https://github.com/kranthi0003/kk/stargazers)

</div>

---

## 🪐 What is this?

A single React + Vite site that packs several distinct experiences behind hash routes:

1. **2D Portfolio** — the main scroll-through site (hero, experience, tech stack, projects, about, terminal, travel, guestbook, contact).
2. **🚀 Solar System Explorer** — NASA Eyes-style orbital orrery where each real planet maps to a portfolio section. Real textures, axial tilts, orbiting moons, Saturn rings.
3. **🎮 3D Gamer Workspace** — a walkable 3D desk scene with LED strips, monitors, neon bars, a soldier NPC (`WASD`), and live GitHub feed.
4. **Mini-apps & games** — battle, collab editor, stranger chat, AstroDither, truth-or-dare, and more.
5. **Content pages** — blog, now, uses, timeline, knowledge base, music.
6. **Floating tools & widgets** — AI twin chat, share cards, calculators, crypto/dev dashboards, meme generator, and a spotlight command palette.

---

## ✨ Features

| Category | What |
|---|---|
| 🐝 **Agent swarm intro** | On the first visit in a tab, any direct link opens with a swarm of agent cursors building the name square by square, then revealing the destination. It does not replay on navigation or reload. Any click, key or scroll skips it, and it is off under reduced motion |
| 🌊 **Scroll flow** | The home page moves with the scroll, Apple-style: cards rise in as a wave, headings light up word by word, sections recede as they leave and the hero sinks back. Scroll up and it all plays in reverse (`src/lib/flow.js`; mark things with `.reveal`, `<Words>` or `data-flow-soft`) |
| 🌌 **3D Solar System** | Real planet textures, fly-to camera, orbiting moons, Saturn rings, NASA Eyes-style HUD (`#/space`) |
| 🎮 **3D Gamer Workspace** | Walkable desk scene, soldier NPC (`WASD`), LED strips, live GitHub feed on monitors (`#/workspace`) |
| 🎨 **AstroDither** | Dithered astro/generative visual experience (`#/astro`) |
| 🤖 **AI twin** | Floating chat that answers as me, in the first person, from my own words; `#/me` talks out loud |
| 🎙️ **Site agent** | Ask by voice; gpt-oss calls tools over the F1 and cricket data and every step is shown live (`#/ask`) |
| 🧰 **Featured tools** | A **Tools** button in the navbar (`src/components/ToolsMenu.jsx`, compact on phones) opens a panel listing each tool with its icon and status: Meeteor (coming soon, [meeteor.dev](https://meeteor.dev)), Say No More (live, [saynomore.app](https://saynomore.app)) and the Model Tracker (`#/models`). Add a tool with one entry in `src/lib/tools.js` (`name`, `tagline`, `status`); leave `href` empty until there is a page to open. Icon artwork lives in `src/components/ToolIcon.jsx`. |
| ⚔️ **Battle & Collab** | Battle minigame (`#/battle`) + multiplayer Monaco editor (`#/collab`) |
| 💬 **Stranger Chat** | Anonymous realtime chat (`#/stranger`) |
| 🃏 **Truth or Dare** | Party game (`#/tod`) |
| 🌍 **3D Travel Globe** | Interactive globe of cities visited |
| 💻 **Terminal + Games** | In-browser CLI with games |
| 📋 **Live GitHub Feed** | Real-time commits via GitHub REST API |
| 📸 **Share Card Generator** | Branded cards drawn on Canvas |
| 📇 **QR vCard** | Scannable contact card via `qrcode.react` |
| 🧮 **Calculators** | Dev calc, carbon calc, salary calc |
| 📈 **Dashboards** | Crypto dashboard, DevNet, service/system status, weather |
| 📝 **Guestbook** | Realtime via Supabase |
| 📰 **Content** | Blog, Now, Uses, Timeline, Knowledge Base, Music and Meal Plan pages |
| 🔒 **Private pages** | Password-protected trip plans, a goal page, study guides (nested diagrams, guided traces and keyboard-accessible component inspection; drills and flashcards), a planner with encrypted on-device progress tracking, an album for 1 gram gold coins with silver by weight under it, a Bitcoin page, a US stocks page, a Wealth page that adds those to everything else, and LATHA Trust; content is encrypted with `scripts/private-payload.mjs` |
| 🥚 **Easter eggs** | Konami/matrix effect, dopamine teaser, hidden `#/skota` & `#/allthebest` notes |

Private study diagrams use scene-local coordinates, parent-group IDs and stable edge IDs for walkthrough highlighting. Keep course copy, labels, explanations, examples and sources in the encrypted payload; the renderer contains only layout and interaction logic.

The private planner (`src/components/PlanTracker.jsx`, payload `src/lib/planPayload.js`) saves progress only in the browser's `localStorage` (`pt_state_v1`), AES-GCM-encrypted with the payload's random `stateKey`; nothing is sent to a server. Backup files use the same key. When editing the payload, decrypt and re-encrypt it without changing `stateKey`, or saved progress and backups become unreadable. Changing the passphrase alone is safe.

The lock in `src/components/Lock.jsx` is for any page that should be private. It takes the page's name, icon and encrypted payload, and loads the page's own code only once the password is right. Every page behind it has the same password, and opening one opens the others in that tab. The password is only held in memory (`src/lib/lock.js`), so a reload asks again, but the browser's password manager can save it. Capitals and spaces don't count: encrypt with the password in lower case and without spaces.

The gold album (`src/components/GoldCoins.jsx`, with its parts in `src/components/gold/`) is behind that lock. Nothing in its code is private, so its payload (`src/lib/goldPayload.js`) is empty. Coins stay in the browser they were entered in (`localStorage` `kk_gold_v1`, through `src/lib/goldStore.mjs`), in backup files, and on devices linked by syncing (below); the lock never reads or changes them. 22K coins count at 91.6% of the 24K rate. Coins without a price count towards the value but not towards profit or loss. The maths is in `src/lib/goldCoins.mjs` (tests: `node --test src/lib/goldCoins.test.mjs`), the ten pictures and the coin painter in `src/lib/goldArt.js`, and everything that moves in `src/lib/goldStage.js`.

Under the album is silver (`src/components/silver/`): ornaments by weight, each entry with its purity (92.5% unless told otherwise) and, if it's known, what was paid. The form asks that for a gram and saves it for all of it (`paid`), and an entry's total only changes when its weight or that price does. It counts as metal only, without making charges. Weights show in grams up to a kilo and in kilos from there, here and on the Wealth page (`showWeight`). `src/lib/silverStage.js` draws it as an anklet, with a bead for every 10 grams and a strand for every 100, or ten times as much once there's over 12 kilos. It has a key of its own, `kk_silver_v1` (`src/lib/silverStore.mjs`), because a tab that's still open with an older page would drop it from the album's. The page's backup files hold both, and restoring one that only has coins leaves the silver alone. The maths is in `src/lib/silver.mjs` (tests: `node --test src/lib/silver.test.mjs`). What's entered on this page has to stay out of the code, its tests and commits too.

Both metals are counted at about what shops in India charge, before GST. No source of that rate allows using it elsewhere, so it's worked out in `src/lib/bullion.mjs`: the rate of IBJA, the jewellers' association, which the trade and banks go by, plus what shops usually add (`SHOPS`, 2% for gold and 10% for silver, in steps of ₹5 a gram for silver, like the boards in shops). Check those two now and then against a shop's own rates. Browsers can't ask IBJA's site, so `scripts/gen-bullion.mjs` reads the newest rates whenever the site is built and writes them to `dist/bullion.json`, which is never committed. `deploy.yml` has two builds on weekdays for that, after the opening and the closing rate come out. Once there can be a newer one, the page also asks [api.dharun.dev](https://api.dharun.dev/docs/bullion), a free and open copy of IBJA's rates, and the script asks it too if IBJA doesn't answer. There are no rates at weekends and on holidays, which is taken into account before one is called old, so **`HOLIDAYS` there needs the new year's list every January**, from IBJA's page (tests: `node --test src/lib/bullion.test.mjs`). When there's no recent rate, the world price from gold-api.com, or from currency-api when that can't be reached, plus 15%, stands in for IBJA's, and the page says so. That's India's import duty on both metals since 13 May 2026 (CBIC notifications 15/2026 and 16/2026-Customs). To stop using IBJA's rates altogether, take the script out of `postbuild`: without its file, every page goes by the world price. A visitor can type in a shop's rate instead, which holds until midnight, and a price from an earlier day is always shown with its date.

The Bitcoin page (`src/components/BitcoinPlan.jsx`, with its parts in `src/components/bitcoin/`) is behind the lock too. What it's about is in its payload (`src/lib/bitcoinPayload.js`) and nowhere else, so keep amounts, dates and addresses out of the code, its comments and its tests (`node --test src/lib/btcLedger.test.mjs`). To change it, decrypt that outside the repository and follow the notes inside. It shares the gold album's parts, and `src/lib/btcArt.js` draws its blocks. Entries stay in the browser they were made in (`localStorage` `btc_ledger_v1`, not encrypted, through `src/lib/btcStore.mjs`), in backup files, and on devices linked by syncing (below). The page had another password until 24 Nov 2026, and `src/lib/stackPayload.js` stays only so records sealed with that one can be opened once.

Syncing keeps the gold, silver, Bitcoin, US stocks and Wealth records the same on someone's own devices. It's off until they turn it on, and then one code, as a QR code, a link (`#/gold/link/…`) or text, links each device to every page that syncs. The code is about 150 random bits and stays on the linked devices. Two things are worked out from it separately (`src/lib/syncCode.mjs`): the id a page's records are saved under, and the key they're encrypted with before they leave. So the database only ever has encrypted records. All of it is in `supabase/sync.sql`, which is pasted into Supabase's SQL Editor once and is safe to run again: four functions that only the site's public key can call, in front of a table nobody can reach. A save built on an old version is refused. There are limits on size, on the number of records and on saves a day, and earlier copies are kept: all of the last day's, then one a day for 30 days that had a save.

`src/lib/syncDoc.mjs` joins the records. Every coin, entry and setting has the time it last changed, the last change wins, and only something marked as deleted is deleted, so a browser that lost its records can't empty the others. Gold goes coin by coin, so a purchase split up on two devices at once is still counted once. For that, `splitOut`, `takeOut` and `editEntry` in `goldCoins.mjs` keep each coin's place in the id of its purchase, and anything else that changes entries should go through them. `src/lib/syncBooks.mjs` lists what is synced; sounds, the last price and the key to old Bitcoin records stay on the device. To sync another page, give it a book there and use `useSync` and the parts in `src/components/sync/`: devices that are already linked start sharing it by themselves. Silver is a book of its own that way, on the gold page. If what's in there changes shape, raise `FORMAT` in `src/lib/syncEngine.mjs`, so a tab that's still open with the old code doesn't write over it. `src/lib/sync.js` runs the engine while one of the pages is open (Wealth keeps the others syncing too), and what people see is in `src/components/sync/`. Tests, with a stand-in for the database: `node --test src/lib/syncEngine.test.mjs`.

The Wealth page (`src/components/Wealth.jsx`, with its parts in `src/components/wealth/`) is everything owned minus everything owed, in one total. Gold, silver, Bitcoin and US stocks come in by themselves: `src/lib/wealthParts.mjs` works out each one with its own page's functions, from the same records and prices, so the two always agree, and it never writes to their records. Silver isn't mentioned until there is some. If something typed in here could be the same silver (`maybeSilver`), the page asks, and leaves it as it is. It has no payload of its own: its lock opens the Bitcoin page's, because that page's functions need it. Everything else is typed in, stays in the browser (`localStorage` `kk_wealth_v1`, through `src/lib/wealthStore.mjs`), in backup files and on linked devices, and must stay out of the code, its tests and commits. The maths is in `src/lib/wealth.mjs` (tests: `node --test src/lib/wealth.test.mjs`): every value is rounded to a rupee before anything is added, so a total is exactly the sum of what's on the page. The emergency fund counts in the total but is kept apart from the investments. To add a category, give it a line in `KINDS` there and a colour in `src/components/wealth/kit.jsx`. `Flower.jsx` draws the sunflower, with a seed for every percent of what's owned, and `Table.jsx` has everything by category, biggest first, with a bar in every row on one scale.

A part that's missing is never counted as nothing without saying so. When a price doesn't load, the last one stands in with its day, and a page with no records on this device says so. The total then says it isn't complete, and isn't kept for the chart. That has one figure for each day the page was open, then one a week after two months, and one a month after a year.

Mutual funds are worth their units times the price AMFI publishes every evening. Browsers can't ask AMFI, so `scripts/gen-funds.mjs` does after every build. It writes every direct growth plan in India to `funds.json`, so the file says nothing about which ones are held, and `src/lib/funds.mjs` reads it. A fund that isn't in the answer keeps its last price, and one that moved by a third in a few days has to stand for a week first.

LATHA Trust (`#/latha`) is behind the same lock for now. The page is all in `src/latha/`, so it can move to a site of its own one day. Everything it says and shows is in `payload.js` there, encrypted, with notes for whoever edits it. Decrypt it outside the repository, and keep what's in it out of the code, commits and `src/brain/`: the other files are only layout and movement. The name is in `name.js`, which the navbar and the lock read too. The vine is drawn by `vine.js`: it climbs through the title (`vineWay.js`), then follows the `data-vine` markers down the page, so moving a marker moves the vine. A visit that starts on this page doesn't load YouTube until another page opens (`src/components/AmbientContext.jsx`).

The US stocks page (`src/components/UsStocks.jsx`, with its parts in `src/components/us-stocks/`) is behind the lock too, with an empty payload like the gold album's (`src/lib/usStocksPayload.js`). Nothing in its code is private, so keep whatever is logged on it out of the code, its tests (`node --test src/lib/usStocks.test.mjs`) and commits. Entries stay in the browser they were made in (`localStorage` `kk_us_stocks_v1`, through `src/lib/usStocksStore.mjs`), in backup files, and on devices linked by syncing (above). The maths is in `src/lib/usStocks.mjs`: a sale takes the oldest shares first, shares that vest count as put in at their value that day, and a buy without units counts at what it cost until they're added. `src/lib/usSkyline.js` draws the skyline, with a building for each month that money went in. The page and its lock are dark whatever the visitor picked for the site: `src/components/AlwaysDark.jsx` does that for whatever is inside it, and turns off the light switch there. To add a fund, give it a name in `usStocks.mjs` and its symbols in `src/lib/usPrices.mjs`. If one is taken out, what was logged under it stays and counts at what it cost.

Its prices come from two places, and `src/lib/usPrices.mjs` reads and checks both (`node --test src/lib/usPrices.test.mjs`). The price right now, and the rupee's, are from CNBC's quotes. The page asks for all of them when it opens, when someone comes back to it, and once a minute while London or New York is open. Each price says whether it's live, with its time, or the last close, with its day. That goes by the exchange's own hours and holidays, because CNBC's market status says "open" all night outside New York. A quote that's missing, in another currency, older than the last close or far from it isn't used, and the page says so. CoinGecko has the rupee if CNBC doesn't.

Every close before that is from Yahoo Finance, whose API can't be called from a browser. `scripts/gen-us-stocks.mjs` fetches them into `us-stocks.json` after every build, and checks the last one against CNBC. Yahoo can have a price for a day the exchange was shut, and take it back later. So such days are left out, and Yahoo's newest answer replaces what was kept, even if it ends earlier. What was kept stays if Yahoo doesn't answer, or fills in the days it has no price for.

A link can open the page with its form filled in, like `#/us-stocks/add?fund=CNDX&date=2030-01-31&amount=100&charges=1&units=2&price=50&rupees=9000`. Everything in it is optional, and it can also have a `kind` (`buy`, `vest` or `sell`) and a `note`. Units for a buy that's still waiting for them go into that buy. Nothing is saved until someone presses Save. `src/lib/usStocksLink.js` takes the details out of the address before anything else reads it, and keeps them in the tab until the page is unlocked.

The routine page (`src/components/TransformationPlan.jsx`) is public and always dark. Its daily diet, the per-100 g food data (IFCT 2017 for Indian foods, USDA FoodData Central for the rest), the ICMR-NIN 2020 targets, the fish swaps and the weekly shopping list live in `src/lib/routineNutrition.mjs`, and every chart and table on the page is worked out from them. Its tests (`node --test src/lib/routineNutrition.test.mjs`) check that the day stays inside the macro targets and under 1,800 kcal, that each vitamin and mineral meets its target except zinc and vitamin D (which food alone can't reach on 1,800 kcal, as the page explains), and that every fish swap keeps the day on target.

The skin and hair journal (`src/components/HealthJournal.jsx`, with its parts in `src/components/health/`) is a tool for any visitor, and always dark, whatever the site theme. Everything they enter stays in their own browser: the journal in `localStorage` (`kk_health_v1`) and progress photos, shrunk on the device, in IndexedDB (`kk-health`). There's no account and nothing is uploaded, so the page offers backup files to keep it safe or move it to another device; a restore shows what's inside before saving anything. Its rules live in `src/lib/healthJournal.mjs` (tests: `node --test src/lib/healthJournal.test.mjs`): results are flagged high or low only against the range the user copies from their report, self-ratings stay separate from doctor and lab results, and a concern only counts as diagnosed when the user marks it doctor confirmed. It never suggests treatments.

The Onward page (`src/components/Onward.jsx`) plays one video, a YouTube Short by Se7en Editzz, from their own post. The site has no rights to it, so **never add the video, or a frame from it, to this repository**: the still and the player both come from YouTube. YouTube doesn't allow its player to be cropped or have anything over it, so the page is laid out around it. The picture fills only the middle half of the upright frame, and the black above and below becomes part of the page when the lights go down. The player loads with the page and the press only starts it, because Safari won't play sound in a player that the tap itself had to load. `WINS` in that file holds the seconds at which each innings fades in, and each one sends a ripple through the dots. `setSuppressed(false)` in `src/components/AmbientContext.jsx` lets the site's music play again but doesn't start it, so the page does that itself on the way out.

The status check (`src/components/SystemStatus.jsx`, opened from the footer) tests what the site depends on from the visitor's browser, except the AI, because every AI request comes out of a small daily allowance. Opening the site never sends one. `src/lib/aiHealth.mjs` learns from the calls the site makes anyway (tests: `node --test src/lib/aiHealth.test.mjs`) and says "not tested" until one has shown that the AI works. Opening the status panel sends one small question if nothing recent is known. When the main model is at its limit but the backup answers, the chat still works, so that isn't an incident.

The AI twin (the floating chat in `src/components/AIChatbot.jsx`, and `#/me` in `src/components/TwinFace.jsx`) answers as me, in the first person, only from the markdown in `src/brain/`. `me.md`, `voice.md` and `boundaries.md` go with every question; the few memories closest to the question come from the other files (`src/lib/twin.js`). It runs on the gpt-oss models through the Groq proxy without web search, keeps private topics offline, and says it's AI when asked. Everything in `src/brain/` ships with the site, so nothing private goes there. To teach it more, answer the questions in `src/brain/interview.md`: each answer becomes a memory and a suggested question. `#/me` speaks with the visitor's browser voice, not mine. Until `public/twin/me.glb` exists it's a voice call with my photo; with it, a 3D me sits in a chair and answers with lip-sync, expressions and gestures ([TalkingHead](https://github.com/met4citizen/TalkingHead), MIT, vendored in `src/vendor/talkinghead`). To make that file, create an avatar from selfies at [Avaturn](https://avaturn.me) (free for non-commercial use), export it as a Type-2 (T2) GLB, and try it at `#/me?preview` (the file stays in the browser) before adding it as `public/twin/me.glb`.

---

## 🛠️ Tech Stack

**Frontend** · React 18 · Vite 5 · Tailwind CSS 3 · PostCSS + Autoprefixer
**3D** · Three.js 0.184 · `@react-three/fiber` 8 · `@react-three/drei` 9
**Editor** · `@monaco-editor/react` · `jszip` (project downloads)
**Backend / Realtime** · Supabase (`@supabase/supabase-js`) · GitHub REST API
**Utilities** · `qrcode.react` (vCard) · `web-vitals`
**Hosting** · GitHub Pages (custom domain via `CNAME`, auto-deploy from `main`)

---

## 🎨 Design

The home page is set in Geist and Geist Mono, on flat panels with one line around them, with small mono labels in brackets and pictures made of dots. It all lives in `src/index.css`:

- **Fonts:** `--font-sans`, `--font-display`, `--font-serif` and `--font-mono`, which Tailwind's `font-*` classes read. The files and their licences are in `public/fonts`. A page with its own look keeps Newsreader, Sora and JetBrains Mono by being in the `.own-type` list.
- **Colour:** every `--k-*` token is mixed from the palette, so it follows the visitor's hue and the light, dark, Matrix and disco modes. `--k-hot` is the one warm accent, for a cursor, a map pin or a single highlight. Live dots are green. `--k-gold` and its shades are for the coins on `#/gold`, `--k-silver` and its shades for the silver there, and `--k-btc` and its shades for the blocks on `#/bitcoin`: they keep their own hue whatever colour the visitor picks. The LATHA Trust page has two of its own that work the same way, `--lt-leaf` and `--lt-rose`, in `src/latha/latha.css`, the US stocks page has a green, `--us`, in `src/components/us-stocks/us-stocks.css`, and the Wealth page keeps to platinum, `--wl`, because its flower has every colour.
- **Parts:** `kk-sheet` (panel), `kk-head` and `kk-label` (section headings), `kk-link`, `kk-chip`, `kk-ctl`, `btn-primary` and `btn-secondary`.
- **Dots:** `src/lib/dotField.js` moves the grids behind the first and last screens, `#/wealth`, `#/gold`, `#/bitcoin`, `#/us-stocks`, `#/latha` and the lock, and stops when they are off screen or motion is reduced. `src/components/Dots.jsx` draws icons from rows of characters.

---

## 🚀 Quick Start

```bash
git clone https://github.com/kranthi0003/kk.git
cd kk
npm install --legacy-peer-deps
npm run dev          # vite dev server
npm run build        # production build → dist/ (runs postbuild feed/movies/news generators)
npm run preview      # preview the production build
```

> **Note:** `--legacy-peer-deps` is required because `@react-three/fiber@8` declares a peer-dep mismatch with `@react-three/drei@9`. This is intentional — drei 9 works fine with fiber 8.

### npm scripts

| Script | What it does |
|--------|--------------|
| `dev` | Vite dev server |
| `build` | Production build to `dist/` |
| `preview` | Serve the built `dist/` locally |
| `postbuild` | Copies `index.html`→`404.html` (SPA fallback) and runs `gen-feed`, `gen-movies`, `gen-news` generators in `scripts/` |

---

## Search visibility

The homepage's `index.html` includes a public HTML profile before React mounts,
canonical and social metadata, and Person/ProfilePage structured data. Keep these
in sync with the visible hero and public profile links. `public/profile.png` is
the stable social-preview image; update it when `assets/profile.png` changes.

`public/robots.txt` points to `public/sitemap.xml`. The sitemap lists only the
canonical homepage: hash routes are not separate crawlable pages, and private
pages must not be added.

After deployment, verify `https://kranthikiran.com/` in Google Search Console,
submit `https://kranthikiran.com/sitemap.xml`, and use URL Inspection to check
indexing and request a crawl of the homepage. Indexing and ranking are controlled
by the search engine, not guaranteed by metadata. Link the site from the matching
public profiles to help establish the identity.

## 🛣️ Routes

Routing is hash-based (SPA, reload-free). Most sub-pages are lazy-loaded.

| Hash | What |
|------|------|
| `#` (or none) | Main 2D portfolio |
| `#/space` | 🪐 Solar System Explorer |
| `#/workspace` | 🎮 3D Gamer Workspace |
| `#/astro` | AstroDither visual experience |
| `#/battle` | Battle minigame |
| `#/collab` | Multiplayer Monaco editor |
| `#/stranger` | Stranger chat |
| `#/routine` | 🏋️ Lock-In 2027 workout and an Indian diet with nutrition charts, plus a weekly shopping checklist; the navbar's Lock-In button opens it (old `#/transformation` links redirect) |
| `#/tod` | Truth or Dare |
| `#/blog`, `#/blog/:slug` | Blog index & posts (`#/dopamine` → `cheap-dopamine`) |
| `#/now` | What I'm doing now |
| `#/uses` | Tools & gear |
| `#/meals` | 🍱 Seven-day Indian meal plan that opens on today, with a weekly shopping list |
| `#/health` | 🧴 Skin and hair journal anyone can use: check-ins, treatments, doctor visits, test results, progress photos and a visit summary, saved only in the visitor's browser |
| `#/timeline` | Certifications & learning journey |
| `#/notes` | Knowledge base / TILs |
| `#/music` | Music library & playlists |
| `#/onward` | ▶️ Onward: a Short by Se7en Editzz, played from their YouTube post |
| `#/reliability` | Reliability Lab (observability dashboard) |
| `#/ask` | 🎙️ Voice agent over the F1 and cricket data |
| `#/models` | Compare OpenRouter catalog ranks and prices, with changes from previous checks in this browser |
| `#/me` | 🗣️ Talk to my AI twin out loud: a 3D me in a chair once `public/twin/me.glb` exists, a voice call until then (`#/me?preview` tries an avatar file) |
| `#/vegas` | 🔒 Private, password-protected trip plan |
| `#/europe` | 🔒 Private, password-protected winter-trip plan |
| `#/singapore` | 🔒 Private, password-protected goal page (also `#/goal-singapore`) |
| `#/tam` | 🔒 Private, password-protected study guide |
| `#/meta` | 🔒 Private, password-protected planner and progress tracker |
| `#/wealth` | 🔒 Private, password-protected total of everything owned and owed, always dark; the navbar's coin with a sunflower opens it |
| `#/gold` | 🔒 Private, password-protected album of 1 gram gold coins, with silver by weight under it (`#/gold/silver`); the navbar's gold coin opens it |
| `#/bitcoin` | 🔒 Private, password-protected Bitcoin page (also `#/stack`); the navbar's Bitcoin icon opens it |
| `#/us-stocks` | 🔒 Private, password-protected page for US stocks, always dark; the navbar's coin with three towers opens it. `#/us-stocks/add?…` fills in its form. The public markets page is `#/stocks` |
| `#/latha` | 🔒 LATHA Trust, private for now and password-protected; the navbar's coin with a hand and a heart opens it. `#/latha/<part>` goes to a part of the page |
| `#/allthebest`, `#/skota` | Private unlisted notes (shared by link) |

---

## 📁 Project Structure

```
├── index.html                # Vite entry
├── vite.config.js            # Vite config
├── tailwind.config.js        # Tailwind theme
├── postcss.config.js
├── package.json              # scripts & deps
├── CNAME                     # custom domain for GitHub Pages
├── scripts/                  # postbuild generators (feed, movies, news) + private-payload.mjs
├── supabase/                 # Supabase functions, and the SQL behind syncing
├── public/                   # static assets, models, planet textures, PWA assets
├── assets/
└── src/
    ├── App.jsx               # Hash router + lazy routes + homepage layout
    └── components/           # 100+ components: sections, pages, tools, widgets
        ├── SpaceExplorer.jsx     # 🪐 solar system
        ├── Workspace.jsx         # 🎮 3D desk scene
        ├── AstroDither.jsx       # dithered astro visuals
        ├── Hero.jsx / Experience.jsx / TechStack.jsx / Projects.jsx / About.jsx
        ├── Terminal.jsx / TravelMap.jsx / Guestbook.jsx / Contact.jsx
        ├── AIChatbot.jsx / TwinFace.jsx  # AI twin: floating chat and #/me (brain in src/brain/)
        ├── ShareCard.jsx / QRvCard.jsx / MemeGenerator.jsx
        ├── CryptoDashboard.jsx / DevNet.jsx / ServiceStatus.jsx / WeatherWidget.jsx
        ├── Blog.jsx / NowPage.jsx / UsesPage.jsx / Timeline.jsx / KnowledgeBase.jsx / MusicPage.jsx
        └── battle/               # BattlePage, CollabEditor, ...
```

---

## 🪐 Solar System Map

The Space Explorer (`#/space`) maps each portfolio section to a real planet:

| Planet | Section | Special |
|--------|---------|---------|
| ☿ Mercury | About | Closest to the sun |
| ♀ Venus | Workspace | Yellow atmosphere haze |
| 🌍 Earth | Experience | **Rotating clouds + moon** |
| ♂ Mars | Tech | Red planet, 2 moons |
| ♃ Jupiter | Projects | Largest, 4 moons |
| ♄ Saturn | Travel | **Alpha-mapped rings** |
| ♅ Uranus | Connect | Tilted 97° + faint ring |
| ♆ Neptune | Guestbook | Farthest blue |

Click any planet → smooth camera fly-to + info drawer → EXPLORE takes you to that section.

---

## 🌟 Credits

- **Planet textures**: [solarsystemscope.com](https://www.solarsystemscope.com/textures/) (CC-BY 4.0)
- **3D NPC**: Mixamo soldier rig
- **Orrery UX inspiration**: [eyes.nasa.gov](https://eyes.nasa.gov/apps/solar-system/)

---

## 📜 License

MIT — fork it, build your own portfolio. Just don't claim my face.

---

<div align="center">

**Built with ☕ + 🧠 + ❤️ by [@kranthi0003](https://github.com/kranthi0003)**

[Website](https://kranthikiran.com) · [Twitter](https://twitter.com/kranthikiran03) · [LinkedIn](https://www.linkedin.com/in/kkiran003/) · [Instagram](https://instagram.com/kranthi.kiran)

</div>
