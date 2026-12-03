import { describe, expect, it } from 'vitest'
import { looksMachineMade, safePhrase, signals } from '../src/text'

describe('safePhrase (redaction)', () => {
  it('keeps short, generic prompts, normalised', () => {
    expect(safePhrase('Fix it!')).toBe('fix it')
    expect(safePhrase('  no.   not like that. ')).toBe('no. not like that')
    expect(safePhrase('continue')).toBe('continue')
  })

  it.each([
    ['too long', 'please refactor the whole thing again now'],
    ['url', 'check https://x.com'],
    ['email', 'mail bob@acme.com'],
    ['path', 'open src/app.ts'],
    ['numbers', 'ticket 48213'],
    ['kebab identifier', 'deploy acme-prod'],
    ['dotted host', 'ping api.acme'],
    ['code', 'x = y;'],
    ['key prefix', 'use sk-abc'],
    ['no letters', '???'],
  ])('drops %s', (_, input) => {
    expect(safePhrase(input)).toBeNull()
  })
})

describe('signals', () => {
  it('detects manners and rage', () => {
    expect(signals('please fix it, thanks').please).toBe(true)
    expect(signals('please fix it, thanks').thanks).toBe(true)
    expect(signals('no, wrong file').no).toBe(true)
    expect(signals('WHY IS THIS BROKEN AGAIN').caps).toBe(true)
    expect(signals('wtf is this shit').swears).toBe(2)
  })
})

describe('looksMachineMade', () => {
  it('skips tool-injected messages', () => {
    expect(looksMachineMade('<system-reminder>…')).toBe(true)
    expect(looksMachineMade('[Request interrupted by user]')).toBe(true)
    expect(looksMachineMade('fix the login bug')).toBe(false)
  })
})
