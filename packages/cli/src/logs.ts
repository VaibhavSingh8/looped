import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { parseCursor, type Accumulator } from '@looped/core'

type Json = Record<string, any>

function* walk(dir: string, depth = 0): Generator<string> {
  if (depth > 6 || !existsSync(dir)) return
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    let st
    try {
      st = statSync(p)
    } catch {
      continue
    }
    if (st.isDirectory()) yield* walk(p, depth + 1)
    else if (name.endsWith('.jsonl')) yield p
  }
}

async function eachLine(file: string, fn: (o: Json) => void) {
  const rl = createInterface({ input: createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity })
  for await (const line of rl) {
    if (!line || line[0] !== '{') continue
    try {
      fn(JSON.parse(line))
    } catch {
      /* skip partial lines */
    }
  }
}

const EDIT_TOOLS = new Set(['Edit', 'MultiEdit', 'Write', 'NotebookEdit'])
const AGENT_TOOLS = new Set(['Task', 'Agent'])

function userText(content: unknown): string | null {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return null
  if (content.some((b: Json) => b?.type === 'tool_result')) return null
  const text = content
    .filter((b: Json) => b?.type === 'text')
    .map((b: Json) => b.text)
    .join(' ')
  return text || null
}

/** ~/.claude/projects/**\/*.jsonl */
export async function readClaudeCode(root: string, acc: Accumulator): Promise<number> {
  const seenMessages = new Set<string>()
  // Resumed/forked sessions replay earlier lines into new files.
  const seenLines = new Set<string>()
  let files = 0
  for (const file of walk(root)) {
    files++
    await eachLine(file, (o) => {
      if (o.uuid) {
        if (seenLines.has(o.uuid)) return
        seenLines.add(o.uuid)
      }
      const ts = o.timestamp ? new Date(o.timestamp) : undefined
      if (o.type === 'user' && !o.isSidechain && !o.isMeta && o.userType !== 'internal') {
        const text = userText(o.message?.content)
        if (text) acc.prompt(ts, text, String(o.sessionId ?? file))
      } else if (o.type === 'assistant' && o.message) {
        const id = o.message.id ?? o.requestId
        if (id && !seenMessages.has(id)) {
          seenMessages.add(id)
          const u = o.message.usage ?? {}
          acc.tokensUsed(
            ts,
            (u.input_tokens ?? 0) +
              (u.output_tokens ?? 0) +
              (u.cache_creation_input_tokens ?? 0) +
              (u.cache_read_input_tokens ?? 0),
          )
          acc.model(ts, o.message.model)
        }
        for (const b of Array.isArray(o.message.content) ? o.message.content : []) {
          if (b?.type !== 'tool_use') continue
          acc.tool(ts)
          if (EDIT_TOOLS.has(b.name)) acc.edit(ts)
          if (AGENT_TOOLS.has(b.name)) acc.agent(ts)
        }
      }
    })
  }
  if (files) acc.source('claude-code')
  return files
}

/** ~/.codex/sessions/YYYY/MM/DD/*.jsonl */
export async function readCodex(root: string, acc: Accumulator): Promise<number> {
  let files = 0
  for (const file of walk(root)) {
    files++
    let total = 0
    let lastTs: Date | undefined
    await eachLine(file, (o) => {
      const ts = o.timestamp ? new Date(o.timestamp) : undefined
      const p = o.payload ?? {}
      if (o.type === 'event_msg' && p.type === 'user_message' && typeof p.message === 'string') {
        acc.prompt(ts, p.message, file)
      } else if (o.type === 'event_msg' && p.type === 'token_count') {
        const t = p.info?.total_token_usage?.total_tokens
        if (typeof t === 'number' && t > total) {
          total = t
          lastTs = ts
        }
      } else if (o.type === 'response_item' && (p.type === 'function_call' || p.type === 'custom_tool_call')) {
        acc.tool(ts)
        const args = typeof p.arguments === 'string' ? p.arguments : typeof p.input === 'string' ? p.input : ''
        if (p.name === 'apply_patch' || args.includes('apply_patch') || args.includes('*** Begin Patch')) acc.edit(ts)
        if (/spawn_agent|delegate/.test(String(p.name))) acc.agent(ts)
      } else if (o.type === 'turn_context') {
        acc.model(ts, p.model)
      }
    })
    acc.tokensUsed(lastTs, total)
  }
  if (files) acc.source('codex')
  return files
}

/**
 * Cursor's globalStorage/state.vscdb. node:sqlite is loaded lazily so older Node just skips Cursor.
 * Rows are streamed one at a time and the database is opened read-only, so it is never modified.
 * If Cursor isn't running, SQLite may still create its usual -wal/-shm sidecar files next to it
 * (Cursor makes the same files itself); `immutable` would avoid that but can misread a live DB.
 */
export async function readCursor(dbPath: string, acc: Accumulator): Promise<number> {
  if (!existsSync(dbPath)) return 0
  let DatabaseSync: typeof import('node:sqlite').DatabaseSync
  try {
    // node:sqlite prints an ExperimentalWarning on some Node versions; hide only that one.
    const emit = process.emitWarning
    process.emitWarning = ((w: unknown, ...rest: unknown[]) => {
      const type = typeof rest[0] === 'string' ? rest[0] : (rest[0] as { type?: string } | undefined)?.type
      if (type === 'ExperimentalWarning' && /sqlite/i.test(String(w))) return
      return (emit as (...a: unknown[]) => void).call(process, w, ...rest)
    }) as typeof process.emitWarning
    try {
      ;({ DatabaseSync } = await import('node:sqlite'))
    } finally {
      process.emitWarning = emit
    }
  } catch {
    return 0
  }
  let db: InstanceType<typeof DatabaseSync> | undefined
  try {
    db = new DatabaseSync(dbPath, { readOnly: true })
    // ';' sorts right after ':', which gives an index-friendly prefix range.
    const composers = db.prepare("select value from cursorDiskKV where key >= 'composerData:' and key < 'composerData;'")
    const bubbles = db.prepare("select key, value from cursorDiskKV where key >= 'bubbleId:' and key < 'bubbleId;'")
    const text = (v: unknown) => (typeof v === 'string' ? v : v instanceof Uint8Array ? Buffer.from(v).toString('utf8') : '')
    function* composerValues() {
      for (const r of composers.iterate()) yield text(r.value)
    }
    function* bubbleRows() {
      for (const r of bubbles.iterate()) yield { key: text(r.key), value: text(r.value) }
    }
    return parseCursor(composerValues(), bubbleRows(), acc)
  } catch {
    return 0
  } finally {
    db?.close()
  }
}
