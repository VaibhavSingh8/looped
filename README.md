# LOOPED

**The year you became the middleware.** Work Wrapped for the AI era, for developers, PMs and designers.

You didn't write the code. You didn't write the doc. You approved it, re-prompted it, and pasted it somewhere else. LOOPED turns your year of prompting into a story you can share. It runs entirely on your device.

## Get yours

| Way in | How | Numbers |
|---|---|---|
| **Let your AI snitch** | One click opens ChatGPT or Claude with the question ready; paste its reply back | Estimated |
| **Hand it to your agent** | `npx looped` (or ask Claude Code / Codex to run it) | Real, from local logs |
| **Drop your export** | Drag in your ChatGPT / Claude data zip as-is | Real |
| **Confess** | 8-question quiz | Estimated |

```sh
npx looped                 # engineer by default
npx looped --as pm         # or designer
npx looped --json          # see exactly what goes into your link
```

## Privacy

- No server, no database, no accounts, no cookies.
- The CLI reads `~/.claude/projects` and `~/.codex/sessions` and makes **zero network requests**.
- Export zips are unzipped in your browser; only `conversations.json` is opened.
- Cards only ever show counts and short phrases you repeated 3+ times. Links, paths, project names, emails and long numbers are dropped.
- Share links keep stats after the `#`, which browsers never send to a server.
- The site's Content-Security-Policy blocks it from sending data anywhere.

## Develop

```sh
npm install
npm run dev        # http://localhost:5173  (card gallery: /gallery.html)
npm test
npm run build
```

Architecture, rules and design system: [AGENTS.md](AGENTS.md) (also read by coding agents). Plan: [docs/ROADMAP.md](docs/ROADMAP.md).

---

Unofficial fan project. Not affiliated with Spotify, OpenAI, Anthropic or your employer. MIT licensed.
