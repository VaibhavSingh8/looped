<p align="center">
  <img src="assets/logo.svg" width="560" alt="LOOPED" />
</p>

<h3 align="center"><i>the year you became the middleware.</i></h3>

<p align="center">
  Your work year in review for the AI era — for anyone who works with AI.<br/>
  Built from your AI history. Roasted with love. <b>Your data never leaves your device.</b>
</p>

<p align="center">
  <a href="https://github.com/whyvaibhavv/looped/actions/workflows/ci.yml"><img src="https://github.com/whyvaibhavv/looped/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/your_data-stays_on_your_device-E4FF3D?labelColor=0D0D0D" alt="Your data stays on your device" />
  <img src="https://img.shields.io/badge/license-MIT-FF3EA5?labelColor=0D0D0D" alt="MIT license" />
</p>

<p align="center">
  <a href="https://looped.whyvaibhavv.com"><b>looped.whyvaibhavv.com</b></a> ·
  <a href="#get-yours">Get yours</a> ·
  <a href="#whats-in-your-story">What's in it</a> ·
  <a href="#privacy">Privacy</a> ·
  <a href="#run-it-locally">Run it locally</a>
</p>

<p align="center">
  <img src="assets/cards.png" width="860" alt="Six sample LOOPED cards: cover, 4,812 agent edits approved, 23% human, a corporate-speak translation, The Human Middleware archetype, and an annual payslip" />
</p>
<p align="center"><sub>Sample cards with made-up numbers. Yours are built from your own year.</sub></p>

---

## Why

This year you didn't write the code. You didn't write the doc. You approved it, re-prompted it, and pasted it somewhere else. You became the API between your agents.

LOOPED turns that year into a story of 13 cards you can tap through and share: how many prompts you typed, how many tokens you burned, how many agent edits you approved (and how many you actually read), when your villain era peaks, whether the robots will spare you, and which of 12 archetypes you are.

## Get yours

Open **[looped.whyvaibhavv.com](https://looped.whyvaibhavv.com)**. Optionally pick (or type) what you do and add a name for your cards, then choose one of four ways in:

| | Way in | Takes | Numbers |
|---|---|---|---|
| 1 | **Let your AI snitch** | 30 sec | Estimated by your AI |
| 2 | **Hand it to your agent** | 1 min | Real, from local logs |
| 3 | **Drop your export** | 2 min | Real, from your chat history |
| 4 | **Confess (quiz)** | 60 sec | Estimated by you |

### 1. Let your AI snitch (easiest)

1. Click **Open ChatGPT** (the question is typed in for you) or **Copy & open Claude** (the question is copied; paste it into the new chat).
2. Send it. Your AI fills in a small stats block from what it remembers about you. Works best with memory or chat history on.
3. Paste its reply back into LOOPED. That's it.

### 2. Hand it to your agent (Claude Code, Codex, Cursor)

Paste this into Claude Code, Codex, Cursor or any agent with a terminal:

```text
Get me my LOOPED. Run `npx -y @whyvaibhavv/looped@latest` in my terminal and tell me the top 3 numbers it prints.
```

Or run it yourself:

```console
$ npx @whyvaibhavv/looped

  LOOPED '26 · reading your logs locally…
  ──────────────────────────────────────
  prompts you typed                4,812
  sessions                           612
  days in the loop                   231
  tokens burned                    48.2M
  agent edits                      2,887
  agents spawned                      14
  "please"                           290
  ──────────────────────────────────────
  sources: claude-code, codex, cursor
  Nothing was uploaded. Your stats live only in this link:

  https://…/#d=1.…
```

It reads `~/.claude/projects`, `~/.codex/sessions` and Cursor's local chat database (opened read-only), makes **zero network requests**, and opens your story in the browser. Needs Node 22.13 or newer.

| Flag | What it does |
|---|---|
| `--as <job>` | Your job, e.g. `--as "teacher"`: tunes the jokes and prints on your cards (default: engineer) |
| `--name <handle>` | Print a name on your cards |
| `--year <yyyy>` | Pick a year (default: this year) |
| `--json` | Show exactly what goes into your link |
| `--no-open` | Print the link instead of opening it |
| `--claude-dir`, `--codex-dir`, `--cursor-db` | Point at logs in a non-default place |

### 3. Drop your export (most accurate)

1. Request your data: **ChatGPT** → Settings → Data controls → Export · **Claude** → Settings → Privacy → Export data.
2. When the email arrives, drop the **.zip as-is** onto LOOPED. No unzipping.
3. It's unzipped and counted inside your browser. Only `conversations.json` is opened.

### 4. Confess

No AI history? Answer eight questions. Brutal honesty encouraged.

## What's in your story

| # | Card | What it says |
|---|---|---|
| 01 | **Cover** | Your name, job, and where the data came from (or that it's an estimate) |
| 02 | **Input** | Prompts typed, sessions, prompts per day |
| 03 | **Fuel** | Tokens burned, in copies of *War and Peace* |
| 04 | **Approvals** | Agent edits (or AI drafts) approved vs. actually read |
| 05 | **On repeat** | Your top prompts, or your prompt style if you never repeat yourself |
| 06 | **Timesheet** | Your villain era: peak day and hour |
| 07 | **Manners audit** | please / thanks / sorry vs. swears and "no." → robot-uprising clearance |
| 08 | **Humanity Index™** | How human your work was. Scientifically meaningless. |
| 09 | **Translation** | What actually happened vs. what you'll post on LinkedIn |
| 10 | **Archetype** | One of 12 collectible types, with rarity |
| 11 | **Roast** | Your AI's honest opinion of you (snitch mode) |
| 12 | **Payslip** | The receipt for your year |
| 13 | **Outro** | Share it |

Every card has a **Truth / LinkedIn** toggle, can be **hidden** before sharing, and saves as a **1080×1920 image** made in your browser.

<details>
<summary><b>The 12 archetypes</b></summary>

| Archetype | You are… |
|---|---|
| The Human Middleware | Moving context between agents |
| The Accept-All Gambler | Skipping the diff, hitting accept |
| The Prompt Novelist | Writing prompts with chapters |
| The 2AM Hotfixer · Midnight Strategist · After-Hours Artist | Doing your best work when nobody can stop you |
| The Robot Diplomat | Saying please. Will be spared. |
| The Rage Prompter | Communicating in caps lock and "no" |
| The Swarm Commander | Running twelve agents at once |
| The Token Furnace | Keeping a data centre warm |
| The Weekend Warrior | Treating Saturday as a day with fewer meetings |
| The Artisanal Human | Still doing things by hand |
| The Streak Machine | Never going a day without asking a machine |
| The Context Courier | Starting a fresh chat. Every. Time. |

</details>

## Privacy

LOOPED is built so that we *can't* see your data.

- **No accounts, no cookies, no tracking.** The site is static files plus one tiny anonymous counter: when a story is made, a shared story is opened or the sample is viewed, the page sends a +1 with just the event name, and we keep daily totals. Never your stats, never an IP or ID ([source](apps/web/worker/index.ts)).
- **Parsing happens on your device:** in your browser (export zips, pasted replies, quiz) or in your terminal (`npx @whyvaibhavv/looped`).
- **Cards only ever show counts** and short phrases you repeated 3+ times, built only from common words. Names, project names, file paths, links, emails and long numbers never make it onto a card.
- **Share links keep stats after the `#`**, which browsers never send to any server.
- **The site is locked down.** Its Content-Security-Policy blocks it from sending data to any other server.

**Check it yourself:**
1. Load the site, **turn off your wifi**, then make your LOOPED, even from an export zip, and save a card. It still works.
2. Run `npx @whyvaibhavv/looped --json` to see every byte that goes into your link.
3. Read the code. The parsers are in [`packages/core`](packages/core/src/parsers) and the CLI is [two files](packages/cli/src).

Full details: the privacy page on the site ([source](apps/web/src/landing/Privacy.tsx)).

## FAQ

**Is this an official Spotify / OpenAI / Anthropic / Cursor thing?** No. LOOPED is an unofficial, independent project and isn't affiliated with any of them.

**Are the numbers real?** From your logs or export, yes. The snitch and the quiz are estimates, and every one of those cards says so: **est. · AI's guess** or **est. · quiz answers**.

**Which tools does the CLI support?** Claude Code, Codex and Cursor today. Gemini CLI and Copilot are next.

**Is it only for developers?** No. Anyone who works with AI can use it: the snitch, the export and the quiz need no terminal, and the jokes adapt to whatever job you type.

**What does it cost?** Nothing. There are no AI calls on our side; your own AI does the snitching.

## Run it locally

Requires **Node 26** (see `.node-version`) and **pnpm** ([install](https://pnpm.io/installation)). It switches to the repo's pinned version on its own.

```sh
git clone https://github.com/whyvaibhavv/looped.git
cd looped
pnpm install
pnpm dev               # http://localhost:5173
```

| Command | What it does |
|---|---|
| `pnpm dev` | Web app with hot reload. Every card in its final frame: `/dev/gallery.html` |
| `pnpm test` | Privacy-critical unit tests (redaction, parsers, share links) |
| `pnpm typecheck` | TypeScript for the web app and the CLI |
| `pnpm build` | Static site → `apps/web/dist`, CLI → `packages/cli/dist` |
| `pnpm cli --no-open` | Run the CLI against your own logs |
| `pnpm -F @looped/web brand` | Regenerate the social image and README art from code |

```
packages/core   the stats contract, redaction, parsers, share links (no dependencies)
packages/cli    npx @whyvaibhavv/looped
apps/web        Vite + React static site: landing, four ways in, story, share
assets/         README art (drawn from code by apps/web/scripts/brand.mjs)
```

**Design system: "Xerox Rave."** Photocopier grain, halftone dots, misregistered print, rubber stamps and receipts. Anton, Space Mono and Instrument Serif; toner `#0D0D0D`, paper `#EEEAE0`, highlighter `#E4FF3D`, pink `#FF3EA5`, blue `#2B3BFF`, orange `#FF6A1A`.

## Contributing

Issues and PRs are welcome. Start with [AGENTS.md](AGENTS.md): it holds the architecture, the privacy rules every change must keep, and the code conventions. Coding agents (Claude Code, Codex, Cursor) read it automatically. Reviewer subagents live in [`.claude/agents`](.claude/agents).

## Credits & license

- Fonts: [Anton](https://fonts.google.com/specimen/Anton), [Space Mono](https://fonts.google.com/specimen/Space+Mono) and [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif), all under the SIL Open Font License 1.1, self-hosted via [Fontsource](https://fontsource.org).
- Product names (ChatGPT, Claude, Codex, Cursor, LinkedIn, X) are used only to say what LOOPED works with. They belong to their owners.

Code: [MIT](LICENSE) © 2026 Vaibhav Singh
