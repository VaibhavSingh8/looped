import { describe, expect, it } from 'vitest'
import { Accumulator } from '../src/accumulator'
import { detectExport, parseChatGPT, parseClaudeExport } from '../src/parsers/exports'

const t = (iso: string) => new Date(iso).getTime() / 1000

describe('export parsers', () => {
  it('reads ChatGPT conversations', () => {
    const data = [
      {
        id: 'c1',
        create_time: t('2026-02-01T10:00:00Z'),
        mapping: {
          a: { message: { author: { role: 'user' }, create_time: t('2026-02-01T10:00:00Z'), content: { content_type: 'text', parts: ['fix it'] }, metadata: {} } },
          b: { message: { author: { role: 'assistant' }, create_time: t('2026-02-01T10:00:05Z'), content: { content_type: 'text', parts: ['ok'] }, metadata: { model_slug: 'gpt-5' } } },
          c: { message: { author: { role: 'user' }, content: { content_type: 'user_editable_context', parts: [] }, metadata: {} } },
          root: { message: null },
        },
      },
    ]
    expect(detectExport(data)).toBe('chatgpt')
    const acc = new Accumulator(2026)
    expect(parseChatGPT(data, acc)).toBe(1)
    expect(acc.build('pm')).toMatchObject({ prompts: 1, topModel: 'GPT-5', sources: ['chatgpt'] })
  })

  it('reads Claude.ai conversations', () => {
    const data = [{ uuid: 'u1', chat_messages: [{ sender: 'human', text: 'make it pop', created_at: '2026-04-01T12:00:00Z' }, { sender: 'assistant', text: 'done', content: [{ type: 'tool_use' }], created_at: '2026-04-01T12:00:03Z' }] }]
    expect(detectExport(data)).toBe('claude')
    const acc = new Accumulator(2026)
    expect(parseClaudeExport(data, acc)).toBe(1)
    expect(acc.build('designer')).toMatchObject({ prompts: 1, toolCalls: 1, sources: ['claude'] })
  })
})
