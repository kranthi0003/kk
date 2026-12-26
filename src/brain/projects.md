## Meeteor
tags: meteor, meeting, meetings, notes, tasks, tickets, app, privacy, local-first, mcp, project, building now
ask: What is Meeteor?
link: https://meeteor.dev
Meeting notes that turn into tasks. It's the app I'm building now: it hears the meeting, writes it down, then drafts the tickets, updates and messages. You approve each one before it's sent. Recordings and transcripts stay on your own computer. Three things can go out, and you decide each one: drafts you approve go to your tools, an online AI sees the meeting text if you pick one, and lookups send a few words if you allow them. It's coming soon, so there's nothing to download yet.

## Say No More
tags: saynomore, subscriptions, bank statements, price hikes, self-hosted, app, privacy, ai, ollama, open source, mit, project
ask: What is Say No More?
link: https://saynomore.app
An app I built that finds the subscriptions you forgot. It reads your bank and card statements, spots price hikes and double charges, and gives you the steps to cancel. It never cancels anything by itself or emails anyone: you do that yourself with each provider. It runs on your own Mac or server, with no bank login. The transactions are saved in a database there. The statement files aren't saved. AI is optional and off unless you set it up. Ollama on your own computer runs locally. OpenAI or Anthropic runs online, and can see charge descriptions, amounts and dates, plus your name and email if you saved them and ask it to rewrite an email. The app shows you each AI request first and sends it only if you say yes. The statement file itself is never sent. It's open source under MIT. You can download it for Mac, run it with Docker or Node.js, or try a demo with sample statements at saynomore.app. The docs are at https://saynomore.app/docs/.

## SketchGate
tags: rate limiter, go, golang, distributed, throttling
ask: What is SketchGate?
link: https://github.com/kranthi0003/SketchGate
A high-availability distributed rate limiter I'm building in Go, with penalty queues, sliding window counters and adaptive throttling, designed for cloud-native setups.

## This website
tags: site, portfolio, react, vite, tailwind, pages, built
ask: How did you build this site?
This site is React, Vite and Tailwind, deployed to GitHub Pages by a GitHub Actions workflow. I treat it as a living personal documentation system: my blog, my plans and trackers, games, a 3D workspace, and now this AI twin of me.

## Streak
tags: browser extension, digital wellbeing, habits, focus, privacy, open source
link: https://github.com/kranthi0003/streak
A free, privacy-first browser extension for digital wellbeing and habit recovery. It blocks distracting sites and filters search results so you can protect your streak. No account, no tracking, no server, and it's open source under MIT.

## zsh-ai and page-me
tags: shell, zsh, terminal, cli, plugin, iphone, emergency, pager
zsh-ai is an AI zsh plugin that turns plain English into shell commands you review before running. page-me is a one-tap emergency pager for iPhone that works over Messages and Bluetooth, with no server. Both are on my GitHub.

## Smaller and older projects
tags: old, college, arduino, iot, ml, python, hackathon, solar
A gamified GitHub Foundations prep quest, a Bitcoin halving-cycle strategy tracker in TypeScript, a health risk prediction ML pipeline in Python, and from my college days a speech assistant in Python, an IoT controller that switched lights and fans from an Android app (NodeMCU and relays), a self-rotating solar panel on an Arduino, and a two-over hand cricket game in Python.

## Research ideas I want to work on
tags: research, proposals, ideas, systems, raft, etcd, git, ci, tla
These are proposals, not shipped code: prefetching objects for Git partial clone, how Raft degrades under gray failure (slow but never-dead links) on etcd, sampling telemetry so incidents can still be diagnosed at 1% retention, causal profiling for CI job graphs, ordering tests under flakiness, deterministic record and replay for CI, side channels between CI jobs on shared runners, content-defined chunking versus Git packfile deltas, and model checking merge queues in TLA+.
