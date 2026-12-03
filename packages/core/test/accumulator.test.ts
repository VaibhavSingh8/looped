import { describe, expect, it } from 'vitest'
import { Accumulator, prettyModel } from '../src/accumulator'

const at = (iso: string) => new Date(iso)

describe('Accumulator', () => {
  it('counts only the target year and only keeps phrases repeated 3+ times', () => {
    const acc = new Accumulator(2026)
    acc.source('claude-code')
    for (let k = 0; k < 3; k++) acc.prompt(at(`2026-03-0${k + 2}T10:00:00`), 'fix it', 's1')
    acc.prompt(at('2026-03-05T23:00:00'), 'deploy the secret project', 's2')
    acc.prompt(at('2026-03-05T23:30:00'), 'once only', 's2')
    acc.prompt(at('2025-12-31T10:00:00'), 'fix it', 'old')
    acc.tokensUsed(at('2026-03-02T10:00:00'), 500)
    acc.tokensUsed(at('2025-03-02T10:00:00'), 999)
    acc.edit(at('2026-03-02T10:00:00'), 2)

    const s = acc.build('engineer')
    expect(s.prompts).toBe(5)
    expect(s.sessions).toBe(2)
    expect(s.activeDays).toBe(4)
    expect(s.longestStreak).toBe(4)
    expect(s.tokens).toBe(500)
    expect(s.agentEdits).toBe(2)
    expect(s.phrases).toEqual([{ text: 'fix it', count: 3 }])
    expect(s.hours[10]).toBe(3)
    expect(s.sources).toEqual(['claude-code'])
    // raw text never survives into the stats
    expect(JSON.stringify(s)).not.toContain('secret')
  })

  it('ignores tool-injected prompts', () => {
    const acc = new Accumulator(2026)
    expect(acc.prompt(at('2026-01-01T10:00:00'), '<command-name>/clear</command-name>', 's')).toBe(false)
    expect(acc.build('pm').prompts).toBe(0)
  })
})

describe('prettyModel', () => {
  it('formats public model names and drops unknowns', () => {
    expect(prettyModel('claude-opus-5-5')).toBe('Claude Opus 5.5')
    expect(prettyModel('claude-sonnet-4-6-20260101')).toBe('Claude Sonnet 4.6')
    expect(prettyModel('gpt-5-2026-01-01')).toBe('GPT-5')
    expect(prettyModel('my-internal-finetune')).toBeUndefined()
  })
})
