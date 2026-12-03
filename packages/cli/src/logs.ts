import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import type { Accumulator } from '@looped/core'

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
