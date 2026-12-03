import type { Accumulator } from '../accumulator'

/* Parsers for the "export your data" zips. They only walk conversations; account files are never opened. */

type Json = Record<string, any>

function date(v: unknown): Date | undefined {
  if (typeof v === 'number') return new Date(v < 1e12 ? v * 1000 : v)
  if (typeof v === 'string') return new Date(v)
  return undefined
}

/** ChatGPT: conversations.json → [{ id, create_time, mapping: { node: { message } } }] */
export function parseChatGPT(conversations: unknown, acc: Accumulator): number {
  if (!Array.isArray(conversations)) return 0
  acc.source('chatgpt')
  let before = acc.promptCount
  for (const conv of conversations as Json[]) {
    const sessionId = String(conv.conversation_id ?? conv.id ?? conv.create_time ?? Math.random())
    const convTs = date(conv.create_time)
    for (const node of Object.values((conv.mapping ?? {}) as Json)) {
      const msg = (node as Json)?.message
      if (!msg) continue
      const ts = date(msg.create_time) ?? convTs
      const role = msg.author?.role
      if (role === 'user') {
        if (msg.metadata?.is_visually_hidden_from_conversation) continue
        const type = msg.content?.content_type
        if (type && type !== 'text' && type !== 'multimodal_text') continue
        const text = (msg.content?.parts ?? []).filter((p: unknown) => typeof p === 'string').join(' ')
        acc.prompt(ts, text, sessionId)
      } else if (role === 'assistant') {
        acc.model(ts, msg.metadata?.model_slug)
        if (msg.recipient && msg.recipient !== 'all') acc.tool(ts)
      } else if (role === 'tool') {
        acc.tool(ts)
      }
    }
  }
  return acc.promptCount - before
}

/** Claude.ai: conversations.json → [{ uuid, chat_messages: [{ sender, text, content, created_at }] }] */
export function parseClaudeExport(conversations: unknown, acc: Accumulator): number {
  if (!Array.isArray(conversations)) return 0
  acc.source('claude')
  let before = acc.promptCount
  for (const conv of conversations as Json[]) {
    const sessionId = String(conv.uuid ?? conv.created_at ?? Math.random())
    for (const m of (conv.chat_messages ?? []) as Json[]) {
      const ts = date(m.created_at)
      const blocks: Json[] = Array.isArray(m.content) ? m.content : []
      if (m.sender === 'human') {
        const text =
          typeof m.text === 'string' && m.text
            ? m.text
            : blocks
                .filter((b) => b?.type === 'text')
                .map((b) => b.text)
                .join(' ')
        acc.prompt(ts, text, sessionId)
      } else {
        for (const b of blocks) if (b?.type === 'tool_use') acc.tool(ts)
      }
    }
  }
  return acc.promptCount - before
}

/** Tells the two export shapes apart. */
export function detectExport(conversations: unknown): 'chatgpt' | 'claude' | null {
  if (!Array.isArray(conversations) || conversations.length === 0) return null
  const first = conversations[0] as Json
  if (first && 'mapping' in first) return 'chatgpt'
  if (first && 'chat_messages' in first) return 'claude'
  return null
}
