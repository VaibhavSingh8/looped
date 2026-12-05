import { describe, expect, it } from 'vitest'
import { Accumulator } from '../src/accumulator'
import { parseCursor } from '../src/parsers/cursor'

const ms = (iso: string) => new Date(iso).getTime()
const j = JSON.stringify

const composer = (id: string, createdAt: number, extra: object = {}) => ({
  key: `composerData:${id}`,
  value: j({ composerId: id, createdAt, ...extra }),
})
const bubble = (c: string, b: string, body: object) => ({ key: `bubbleId:${c}:${b}`, value: j({ bubbleId: b, ...body }) })

describe('cursor parser', () => {
  const created = ms('2026-03-03T09:00:00Z')

  const composers = [
    // old inline format: items carry no timestamps, so they use the composer's createdAt
    j({
      composerId: 'old',
      createdAt: created,
      conversation: [
        { type: 1, bubbleId: 'o1', text: 'fix the login bug' },
        { type: 2, bubbleId: 'o2', text: 'sure', toolFormerData: { name: 'edit_file_v2' }, tokenCount: { inputTokens: 100, outputTokens: 20 } },
        { type: 2, bubbleId: 'o3', toolFormerData: { name: 'read_file' } },
      ],
    }),
    j({
      composerId: 'new',
      createdAt: created,
      subComposerIds: ['sub1', 'sub2'],
      fullConversationHeadersOnly: [{ bubbleId: 'n1', type: 1 }],
    }),
    j({ composerId: 'sub1', createdAt: created, fullConversationHeadersOnly: [{ bubbleId: 's1', type: 1 }] }),
    j({ composerId: 'last-year', createdAt: ms('2025-12-30T09:00:00Z'), conversation: [{ type: 1, bubbleId: 'l1', text: 'old news' }] }),
    'null',
    '{not json',
  ]

  const bubbles = [
    bubble('new', 'n1', { type: 1, text: 'add a dark mode toggle' }),
    bubble('new', 'n2', { type: 1, text: 'now make it blue', createdAt: '2026-03-04T10:00:00Z' }),
    bubble('new', 'n3', { type: 1, text: 'and keep it simple', timingInfo: { clientStartTime: ms('2026-03-05T11:00:00Z') } }),
    bubble('new', 'n4', { type: 1, text: 'timing zero falls back', timingInfo: { clientStartTime: 0 } }),
    bubble('new', 'n5', { type: 1, text: '<system-reminder>injected</system-reminder>' }),
    bubble('new', 'n6', { type: 2, tokenCount: { inputTokens: 1000, outputTokens: 50 }, toolFormerData: { name: 'search_replace' } }),
    bubble('new', 'n6', { type: 2, tokenCount: { inputTokens: 1000, outputTokens: 50 }, toolFormerData: { name: 'search_replace' } }),
    bubble('new', 'n7', { type: 2, toolFormerData: { name: 'grep' } }),
    // already counted from the inline conversation
    bubble('old', 'o2', { type: 2, tokenCount: { inputTokens: 100, outputTokens: 20 }, toolFormerData: { name: 'edit_file_v2' } }),
    // subagent: user turn is written by the parent agent, but its work counts
    bubble('sub1', 's1', { type: 1, text: 'research the codebase please' }),
    bubble('sub1', 's2', { type: 2, tokenCount: { inputTokens: 10, outputTokens: 5 }, toolFormerData: { name: 'codebase_search' } }),
    bubble('last-year', 'l2', { type: 2, tokenCount: { inputTokens: 9999, outputTokens: 1 }, createdAt: '2025-12-30T09:00:00Z' }),
    { key: 'bubbleId:new:bad', value: 'null' },
    { key: 'bubbleId:new:worse', value: '{oops' },
    { key: 'bubbleId:orphan', value: j({ type: 1, text: 'no composer id in key' }) },
  ]

  it('counts what the human typed and what the agent did', () => {
    const acc = new Accumulator(2026)
    expect(parseCursor(composers, bubbles, acc)).toBe(4)
    const s = acc.build('engineer')
    expect(s.sources).toEqual(['cursor'])
    // o1, n1 (composer date), n2, n3, n4 (composer date); not n5, not sub1's s1
    expect(s.prompts).toBe(5)
    expect(s.sessions).toBe(2)
    expect(s.tokens).toBe(120 + 1050 + 15)
    expect(s.agentEdits).toBe(2)
    expect(s.toolCalls).toBe(2 + 1 + 1 + 1)
    expect(s.agentsSpawned).toBe(2)
    expect(s.months[2]).toBe(5)
    expect(s.activeDays).toBe(3)
  })

  it('reports no source when nothing parses', () => {
    const acc = new Accumulator(2026)
    expect(parseCursor(['null', '{x'], [], acc)).toBe(0)
    expect(acc.build('engineer').sources).toEqual([])
  })
})
