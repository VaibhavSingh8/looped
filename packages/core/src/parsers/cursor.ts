import type { Accumulator } from '../accumulator'

type Json = Record<string, any>

const EDIT_TOOLS = new Set(['search_replace', 'apply_patch', 'write', 'delete_file'])
const isEditTool = (name: string) => name.startsWith('edit_file') || EDIT_TOOLS.has(name)

function parse(raw: string): Json | undefined {
  try {
    const o = JSON.parse(raw)
    return o && typeof o === 'object' && !Array.isArray(o) ? o : undefined
  } catch {
    return undefined
  }
}

function toDate(v: unknown): Date | undefined {
  if (typeof v !== 'number' && typeof v !== 'string') return undefined
  if (typeof v === 'number' && !(v > 0)) return undefined
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? undefined : d
}

/**
 * Cursor's state.vscdb: `composerData:*` rows are chats, `bubbleId:<chat>:<id>` rows are
 * messages. Most user bubbles carry no timestamp, so they inherit the chat's start time.
 * Returns the number of chats seen.
 */
export function parseCursor(
  composers: Iterable<string>,
  bubbles: Iterable<{ key: string; value: string }>,
  acc: Accumulator,
): number {
  const starts = new Map<string, Date | undefined>()
  const subagents = new Set<string>()
  const seen = new Set<string>()

  const message = (composerId: string, b: Json, fallback: Date | undefined) => {
    const id = typeof b.bubbleId === 'string' ? b.bubbleId : undefined
    if (id) {
      const k = `${composerId}:${id}`
      if (seen.has(k)) return
      seen.add(k)
    }
    const ts = toDate(b.createdAt) ?? toDate(b.timingInfo?.clientStartTime) ?? fallback
    if (b.type === 1) {
      // A subagent's "user" turns are the parent agent talking, not the person.
      if (typeof b.text === 'string' && !subagents.has(composerId)) acc.prompt(ts, b.text, `cursor:${composerId}`)
    } else if (b.type === 2) {
      const t = b.tokenCount
      if (t) acc.tokensUsed(ts, (Number(t.inputTokens) || 0) + (Number(t.outputTokens) || 0))
      const tool = b.toolFormerData?.name
      if (typeof tool === 'string' && tool) {
        acc.tool(ts)
        if (isEditTool(tool)) acc.edit(ts)
      }
    }
  }

  const inline: [string, Json[]][] = []
  for (const raw of composers) {
    const c = parse(raw)
    if (!c || typeof c.composerId !== 'string') continue
    const start = toDate(c.createdAt)
    starts.set(c.composerId, start)
    const subs = Array.isArray(c.subComposerIds) ? c.subComposerIds.filter((s: unknown) => typeof s === 'string') : []
    for (const s of subs) subagents.add(s)
    acc.agent(start, subs.length)
    if (Array.isArray(c.conversation)) inline.push([c.composerId, c.conversation])
  }

  // Subagent ids are only complete once every composer is read.
  for (const [id, items] of inline) {
    for (const item of items) if (item && typeof item === 'object') message(id, item, starts.get(id))
  }

  for (const { key, value } of bubbles) {
    const m = /^bubbleId:([^:]+):(.+)$/.exec(key)
    if (!m || !starts.has(m[1])) continue
    const b = parse(value)
    if (b) message(m[1], { ...b, bubbleId: b.bubbleId ?? m[2] }, starts.get(m[1]))
  }

  if (starts.size) acc.source('cursor')
  return starts.size
}
