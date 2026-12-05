# LOOPED — agent guide

LOOPED is a work year-in-review for the AI era ("the year you became the middleware").
Audience: anyone who works with AI; the jokes are tuned for engineers, PMs, designers, plus a generic "other", picked from whatever job the user types (optional). Solo side project, built to go viral. Tone: roast with a warm ending.

## The one rule: the user's data never leaves their device

Every feature must keep this true. If a change would send user data anywhere, stop and ask.

- No accounts, no cookies. The web app is a static site. The only server code is the anonymous story counter in `apps/web/worker`: requests carry an event name only, and it stores daily totals per event. Never send stats, text, IDs or anything about the person to it, and never store IPs or user agents. `apps/web/src/lib/count.ts` is the one allowed `fetch` on the site; it sends a fixed event name and nothing else.
- Raw prompts / file paths / project names never leave the parser. Only counts and **redacted short phrases** (see `packages/core/src/text.ts → safePhrase`) can reach a card.
- Phrases must repeat ≥ 3 times before they can appear (`PHRASE_MIN_REPEATS`).
- Share links carry stats only in the URL **fragment** (`#d=…`), which browsers never send to servers.
- The CLI makes **zero network requests**. Don't add any.
- `apps/web/public/_headers` sets a CSP with `connect-src 'self'`. Don't loosen it without discussing.
- Estimated numbers (AI snitch, quiz) must be marked `measured: false` so cards show "est.".

## Layout

```
packages/core   Pure TS, no deps. The stats contract every way-in produces.
  schema.ts       LoopedStats — the single data shape
  text.ts         text signals + redaction (safePhrase, looksMachineMade)
  accumulator.ts  parsers feed events → build() returns LoopedStats
  sanitize.ts     validate untrusted input (share links, AI snitch JSON)
  share.ts        #fragment encode/decode (codec injected per platform)
  parsers/        ChatGPT + Claude.ai export parsers (pure functions)
  test/           vitest for privacy-critical logic only — run before every commit
packages/cli    `npx @whyvaibhavv/looped` — reads ~/.claude/projects, ~/.codex/sessions + Cursor's state.vscdb (node:sqlite). esbuild bundles core in.
apps/web        Vite + React 19 + motion. Static build → Cloudflare Workers static assets (wrangler.jsonc).
  worker/         the anonymous story counter (Durable Object, /api/hit/* and /api/stats). Nothing else runs server-side.
  lib/            derive.ts (insights + archetypes), prompts.ts, share.ts, exportWorker.ts
  story/          cards.tsx (the deck), StoryPlayer, ShareSheet, exportCard (PNG), primitives
  landing/        Landing, the four ways in (sheets.tsx, Quiz.tsx), Privacy
  dev/            card gallery: every card in its final frame, for design QA (not shipped)
```

## Four ways in → one shape

AI snitch (user's own ChatGPT/Claude fills a JSON) · agent/CLI (local logs) · export zip (parsed in a Web Worker) · quiz.
All produce `LoopedStats`. Cards only read `Insights` from `derive(stats)`. Add a new source = new parser feeding `Accumulator`, nothing else changes.

## Commands

```
pnpm dev            web app on :5173 (gallery at /dev/gallery.html)
pnpm test           core unit tests (vitest)
pnpm typecheck      web + cli
pnpm build          static site → apps/web/dist, CLI → packages/cli/dist
pnpm cli --no-open  run the CLI on your own logs
```

Set `LOOPED_SITE_URL` when building the CLI for release (defaults to localhost).

## Design system: "Xerox Rave"

Photocopier grain, halftone dots, colour misregistration, rubber stamps, receipts, punch cards.
Tokens in `apps/web/src/styles.css`: toner `#0D0D0D`, paper `#EEEAE0`, highlighter `#E4FF3D`, pink `#FF3EA5`, blue `#2B3BFF`, orange `#FF6A1A`.
Type: Anton (display), Space Mono (labels), Instrument Serif italic (the sarcastic voice). Fonts are self-hosted via @fontsource — never load Google Fonts from their CDN.
Cards size everything in `cqw` so they scale and export at 1080×1920. New cards: add a component in `story/cards.tsx`, register it in `buildDeck`, check it in the gallery.

## Code conventions

- TypeScript strict. Small pure functions. Name things for what they mean (`humanPct`, not `x`).
- Core stays dependency-free and framework-free.
- No raw text in state that outlives a parser call.
- Comments explain *why* (a privacy reason, a format quirk, a non-obvious trade-off), never *what*. No section banners, no restating the code.
- Never use "Wrapped" (Spotify's brand) or other companies' logos/trademarks in product copy or images. Naming products to say what LOOPED works with is fine. No ® on LOOPED: it isn't registered.
- Copy lives next to the card that uses it; keep jokes kind — roast habits, never identities.
- Don't add a dependency for something 20 lines can do. Pin exact versions; shared ones (TypeScript, Node types) go in the `catalog:` in `pnpm-workspace.yaml`.
- pnpm's supply-chain guards in `pnpm-workspace.yaml` stay on: versions under 7 days old are refused, and only allowlisted packages (`allowBuilds`) may run install scripts. Don't bypass them without discussing.
- Folder structure: one `assets/` at the repo root (README/repo images); `apps/web/public/` only for files the site serves; dev-only tooling in `apps/web/dev/`; build scripts in `<package>/scripts/`. Before adding a folder, check whether one already does that job. No new top-level folders without a reason.
- Tests only where a silent bug would leak data or break links: redaction, parsers, sanitising, share encoding (`packages/core/test`). No UI/component/snapshot tests: check visuals in the gallery instead.
- Core logic (parsers, redaction) is test-first: write the tiny fixture + expected counts, then the code.
- Commit per feature (`feat(core): …`, `feat(web): …`, `fix(cli): …`), one PR per phase.

## Subagents (`.claude/agents/`)

Doers run on Sonnet (cheap, focused); reviewers run on Opus. The main session (Opus) plans, integrates, and reviews every Sonnet change before it's committed.

| Agent | Model | Job |
|---|---|---|
| `copywriter` | sonnet | jokes, card copy, archetypes, quiz, snitch prompt |
| `parser-engineer` | sonnet | new log/export parsers + tests |
| `privacy-auditor` | opus | read-only: can any data leave the device or reach a card unredacted? |
| `visual-qa` | opus | read-only: card overflow/contrast/layout in the gallery |
| `code-reviewer` | opus | read-only: correctness + clean code before each phase PR |

Run `privacy-auditor` on any change touching parsers, share, CLI or network. Run `code-reviewer` before opening each phase PR.

## Roadmap

Maintainer notes (roadmap, deploy steps) live in `notes/`, which is gitignored and local only. Never commit them.
