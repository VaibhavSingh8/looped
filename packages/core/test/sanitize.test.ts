import { describe, expect, it } from 'vitest'
import { jobLabel, parseSnitchText, professionFor, safeLine, sanitizeStats } from '../src/sanitize'

describe('parseSnitchText', () => {
  it('pulls JSON out of a chatty, fenced reply and marks it estimated', () => {
    const s = parseSnitchText('Sure! Here you go:\n```json\n{"profession":"designer","prompts":"2,140","peak_hour":23,"top_phrases":[{"text":"make it pop","count":40},{"text":"see https://evil.com","count":9}],"roast":"You treat me like an intern."}\n```')!
    expect(s.profession).toBe('designer')
    expect(s.prompts).toBe(2140)
    expect(s.measured).toBe(false)
    expect(s.sources).toEqual(['ai-snitch'])
    expect(s.phrases).toEqual([{ text: 'make it pop', count: 40 }])
    expect(s.hours.indexOf(Math.max(...s.hours))).toBe(23)
    expect(s.roast).toBe('You treat me like an intern.')
  })

  it('returns null when there is no JSON', () => {
    expect(parseSnitchText('I cannot help with that')).toBeNull()
  })
})

describe('typed jobs', () => {
  it('map to the closest joke set, and anything else to "other"', () => {
    expect(professionFor('Software development')).toBe('engineer')
    expect(professionFor('UX researcher')).toBe('designer')
    expect(professionFor('Product Manager')).toBe('pm')
    expect(professionFor('Recruiter')).toBe('other')
    expect(professionFor('')).toBe('other')
  })

  it('keep only characters that are safe inside a quoted shell argument', () => {
    expect(jobLabel('teacher"; rm -rf ~ `x` $(y)')).toBe('teacher rm -rf x y')
    expect(jobLabel('UX/UI & research')).toBe('UX/UI & research')
    expect(jobLabel('--json')).toBe('json')
    expect(jobLabel('   ')).toBeUndefined()
    expect(sanitizeStats({ job: 'a'.repeat(60) }).job).toHaveLength(24)
  })
})

describe('sanitizeStats', () => {
  it('clamps hostile input from a share link', () => {
    const s = sanitizeStats({ year: 3000, prompts: -5, activeDays: 9999, handle: '<img onerror=x>', sources: ['evil', 'quiz'], hours: [1, 'x'] })
    expect(s.year).toBe(2100)
    expect(s.prompts).toBe(0)
    expect(s.activeDays).toBe(366)
    expect(s.handle).toBe('img onerrorx')
    expect(s.sources).toEqual(['quiz'])
    expect(s.hours).toHaveLength(24)
  })

  it('safeLine drops links and long numbers', () => {
    expect(safeLine('call me at 5551234')).toBeUndefined()
    expect(safeLine('go to www.site')).toBeUndefined()
    expect(safeLine('go to evilcom.io now')).toBeUndefined()
    expect(safeLine('visit evil dot com')).toBeUndefined()
    expect(safeLine('kind roast')).toBe('kind roast')
  })
})
