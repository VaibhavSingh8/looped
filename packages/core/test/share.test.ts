import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { Accumulator } from '../src/accumulator'
import { decodePayload, encodePayload } from '../src/share'

describe('share payload', () => {
  it('round-trips through the #fragment format', async () => {
    const acc = new Accumulator(2026)
    for (let k = 0; k < 4; k++) acc.prompt(new Date(`2026-05-0${k + 1}T09:00:00`), 'continue', 's')
    const stats = { ...acc.build('engineer'), handle: 'vaibhav' }
    const payload = await encodePayload(stats, (b) => deflateRawSync(b))
    expect(payload.startsWith('1.')).toBe(true)
    expect(payload).toMatch(/^[\w.-]+$/)
    const back = await decodePayload(payload, (b) => inflateRawSync(b))
    expect(back).toMatchObject({ prompts: 4, handle: 'vaibhav', phrases: [{ text: 'continue', count: 4 }] })
  })

  it('keeps a 0% self-reported answer (0 is an answer, not missing)', async () => {
    const stats = { ...new Accumulator(2026).build('pm', false), aiSharePct: 0 }
    const back = await decodePayload(await encodePayload(stats, (b) => deflateRawSync(b)), (b) => inflateRawSync(b))
    expect(back?.aiSharePct).toBe(0)
  })

  it('rejects garbage', async () => {
    expect(await decodePayload('2.abc', (b) => b)).toBeNull()
    expect(await decodePayload('1.!!!', (b) => inflateRawSync(b))).toBeNull()
  })
})
