import { spawn } from 'node:child_process'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { deflateRawSync } from 'node:zlib'
import { Accumulator, encodePayload, jobLabel, PROFESSIONS, professionFor } from '@looped/core'
import { readClaudeCode, readCodex, readCursor } from './logs'

/*
 * npx @whyvaibhavv/looped
 * Reads your local Claude Code, Codex + Cursor logs, counts things, and opens your story.
 * This file makes zero network requests. Your stats travel only in the link's #fragment,
 * which browsers never send to any server.
 */

declare const __SITE_URL__: string
declare const __VERSION__: string

const args = process.argv.slice(2)
const flag = (name: string) => args.includes(`--${name}`)
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : undefined
}

const c = {
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`,
  hi: (s: string) => `\x1b[38;2;228;255;61m${s}\x1b[0m`,
  pink: (s: string) => `\x1b[38;2;255;62;165m${s}\x1b[0m`,
}

function help() {
  console.log(`
  ${c.hi(c.bold('LOOPED'))} ${c.dim('— the year you became the middleware')}

  Usage: npx @whyvaibhavv/looped [options]

    --as <job>                    what you do, e.g. "teacher" (default: engineer)
    --year <yyyy>                 which year (default: this year)
    --name <handle>               name to print on your cards
    --no-open                     just print the link
    --json                        print the stats JSON (exactly what goes in the link)
    --claude-dir <path>           default: ~/.claude/projects
    --codex-dir <path>            default: ~/.codex/sessions
    --cursor-db <path>            default: Cursor's state.vscdb for your OS
    --url <site>                  default: ${__SITE_URL__}

  Nothing is uploaded. Ever. Read the source: it's one file.
`)
}

const fmt = (n: number) =>
  n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : n.toLocaleString('en-US')

/** Only https (or http on localhost) — never file:, javascript: or anything a shell could misread. */
function siteUrl(raw: string): string {
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    throw new Error(`--url must be a full URL, got "${raw}"`)
  }
  const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1'
  if (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) throw new Error('--url must use https')
  return u.origin
}

function openUrl(url: string) {
  if (process.platform === 'win32') {
    // `start` goes through cmd; our URL is origin + base64url fragment, but escape metacharacters anyway.
    const safe = url.replace(/[&|<>^%]/g, (c) => `^${c}`)
    spawnDetached('cmd', ['/c', 'start', '""', safe])
  } else {
    spawnDetached(process.platform === 'darwin' ? 'open' : 'xdg-open', [url])
  }
}

function spawnDetached(cmd: string, a: string[]) {
  try {
    spawn(cmd, a, { stdio: 'ignore', detached: true }).unref()
  } catch {
    /* printing the link is enough */
  }
}

function cursorDbPath(): string {
  const tail = ['Cursor', 'User', 'globalStorage', 'state.vscdb']
  if (process.platform === 'darwin') return join(homedir(), 'Library', 'Application Support', ...tail)
  if (process.platform === 'win32') return join(process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming'), ...tail)
  return join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), ...tail)
}

async function main() {
  if (flag('help') || flag('h')) return help()
  const year = Number(opt('year')) || new Date().getFullYear()
  // Without --as we assume engineer: everyone running this has coding-agent logs.
  const as = opt('as')
  const profession = as ? professionFor(as) : 'engineer'
  const claudeDir =
    opt('claude-dir') ?? join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'projects')
  const codexDir = opt('codex-dir') ?? join(process.env.CODEX_HOME ?? join(homedir(), '.codex'), 'sessions')

  const cursorDb = opt('cursor-db') ?? cursorDbPath()

  if (!flag('json')) console.log(`\n  ${c.hi(c.bold('LOOPED'))} ${c.dim(`'${String(year).slice(2)} · reading your logs locally…`)}`)

  const acc = new Accumulator(year)
  const claudeFiles = await readClaudeCode(claudeDir, acc)
  const codexFiles = await readCodex(codexDir, acc)
  const cursorChats = await readCursor(cursorDb, acc)
  const stats = acc.build(profession, true)
  const handle = opt('name')
  if (handle) stats.handle = handle.slice(0, 24)
  if (as && !(PROFESSIONS as readonly string[]).includes(as.toLowerCase())) stats.job = jobLabel(as)

  if (flag('json')) {
    console.log(JSON.stringify(stats, null, 2))
    return
  }

  if (stats.prompts === 0) {
    console.log(`
  ${c.pink('No prompts found for ' + year + '.')}
  Looked in:
    ${claudeDir} ${c.dim(`(${claudeFiles} files)`)}
    ${codexDir} ${c.dim(`(${codexFiles} files)`)}
    ${cursorDb} ${c.dim(`(${cursorChats} chats)`)}
  Try the AI snitch or the quiz on the website instead.
`)
    process.exitCode = 1
    return
  }

  const site = siteUrl(opt('url') ?? __SITE_URL__)
  const link = `${site}/#d=${await encodePayload(stats, (b) => deflateRawSync(b))}`
  const rows: [string, string][] = [
    ['prompts you typed', fmt(stats.prompts)],
    ['sessions', fmt(stats.sessions)],
    ['days in the loop', fmt(stats.activeDays)],
    ['tokens burned', fmt(stats.tokens)],
    ['agent edits', fmt(stats.agentEdits)],
    ['agents spawned', fmt(stats.agentsSpawned)],
    ['"please"', fmt(stats.please)],
  ]
  console.log(c.dim('  ' + '─'.repeat(38)))
  for (const [k, v] of rows) console.log(`  ${k.padEnd(26)}${c.bold(v.padStart(12))}`)
  console.log(c.dim('  ' + '─'.repeat(38)))
  console.log(`  ${c.dim('sources:')} ${stats.sources.join(', ')}`)
  console.log(`  ${c.dim('Nothing was uploaded. Your stats live only in this link:')}\n`)
  console.log(`  ${c.hi(link)}\n`)
  if (!flag('no-open')) openUrl(`${link}&me=1`)
}

main().catch((e) => {
  console.error('looped failed:', e?.message ?? e)
  process.exitCode = 1
})
