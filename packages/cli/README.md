# @whyvaibhavv/looped

**The year you became the middleware.** Your AI work year, as a story you can share.

```sh
npx @whyvaibhavv/looped
```

Reads your local **Claude Code** (`~/.claude/projects`), **Codex** (`~/.codex/sessions`) and **Cursor** (its local chat database, Node 22.13+) logs, counts what you did this year, and opens your LOOPED story in the browser.

- **Zero network requests.** The CLI only reads files and opens your browser.
- **Nothing is uploaded.** Your stats travel in the link after `#`, which browsers never send to a server.
- **Redacted.** Only counts and short phrases you repeated 3+ times. No project names, paths, links or code.

```sh
npx @whyvaibhavv/looped --as "teacher"    # any job: tunes the jokes
npx @whyvaibhavv/looped --name yourhandle # printed on your cards
npx @whyvaibhavv/looped --json            # see exactly what goes into the link
npx @whyvaibhavv/looped --no-open         # just print the link
npx @whyvaibhavv/looped --year 2026
npx @whyvaibhavv/looped --cursor-db <path> # non-default Cursor state.vscdb
```

Not using Claude Code, Codex or Cursor? Use the AI snitch or your ChatGPT/Claude export on the website.

MIT · [source](https://github.com/whyvaibhavv/looped)
