import { spawn } from 'node:child_process'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { deflateRawSync } from 'node:zlib'
import { Accumulator, encodePayload, PROFESSIONS, type Profession } from '@looped/core'
import { readClaudeCode, readCodex } from './logs'

/*
 * npx looped
 * Reads your local Claude Code + Codex logs, counts things, and opens your story.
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

  Usage: npx looped [options]

    --as <engineer|pm|designer>   who you are (default: engineer)
    --year <yyyy>                 which year (default: this year)
    --name <handle>               name to print on your cards
    --no-open                     just print the link
    --json                        print the stats JSON (exactly what goes in the link)
    --claude-dir <path>           default: ~/.claude/projects
    --codex-dir <path>            default: ~/.codex/sessions
    --url <site>                  default: ${__SITE_URL__}

  Nothing is uploaded. Ever. Read the source: it's one file.
`)
}

const fmt = (n: number) =>
  n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : n.toLocaleString('en-US')

function openUrl(url: string) {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open'
  const a = process.platform === 'win32' ? ['/c', 'start', '""', url.replace(/&/g, '^&')] : [url]
  try {
    spawn(cmd, a, { stdio: 'ignore', detached: true }).unref()
  } catch {
    /* printing the link is enough */
  }
}

async function main() {
  if (flag('help') || flag('h')) return help()
  const year = Number(opt('year')) || new Date().getFullYear()
  const as = (opt('as') ?? 'engineer').toLowerCase()
  const profession: Profession = (PROFESSIONS as readonly string[]).includes(as) ? (as as Profession) : 'engineer'
  const claudeDir =
    opt('claude-dir') ?? join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'projects')
  const codexDir = opt('codex-dir') ?? join(process.env.CODEX_HOME ?? join(homedir(), '.codex'), 'sessions')

  if (!flag('json')) console.log(`\n  ${c.hi(c.bold('LOOPED'))} ${c.dim(`'${String(year).slice(2)} · reading your logs locally…`)}`)

  const acc = new Accumulator(year)
  const claudeFiles = await readClaudeCode(claudeDir, acc)
  const codexFiles = await readCodex(codexDir, acc)
  const stats = acc.build(profession, true)
  const handle = opt('name')
  if (handle) stats.handle = handle.slice(0, 24)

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
  Try the AI snitch or the quiz on the website instead.
`)
    process.exitCode = 1
    return
  }

  const site = (opt('url') ?? __SITE_URL__).replace(/\/$/, '')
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
