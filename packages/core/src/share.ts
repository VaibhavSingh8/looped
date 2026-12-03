import type { LoopedStats } from './schema'
import { sanitizeStats } from './sanitize'

/**
 * Share links put stats after `#`, which browsers never send to a server.
 * Format: #d=1.<base64url(deflate-raw(JSON))>
 */
export const SHARE_PREFIX = '1.'

export function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** Self-reported answers where 0 is a real answer, not "missing". */
const ZERO_IS_MEANINGFUL = new Set<string>(['aiSharePct', 'diffsReadPct', 'meetingsPerWeek'])

export function compact(stats: LoopedStats): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(stats)) {
    if (v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) continue
    if (v === 0 && !ZERO_IS_MEANINGFUL.has(k)) continue
    if (Array.isArray(v) && v.every((x) => x === 0)) continue
    out[k] = v
  }
  return out
}

type Codec = (b: Uint8Array) => Uint8Array | Promise<Uint8Array>

export async function encodePayload(stats: LoopedStats, deflate: Codec): Promise<string> {
  const json = JSON.stringify(compact(stats))
  return SHARE_PREFIX + toBase64Url(await deflate(new TextEncoder().encode(json)))
}

export async function decodePayload(payload: string, inflate: Codec): Promise<LoopedStats | null> {
  if (!payload.startsWith(SHARE_PREFIX)) return null
  try {
    const json = new TextDecoder().decode(await inflate(fromBase64Url(payload.slice(SHARE_PREFIX.length))))
    return sanitizeStats(JSON.parse(json))
  } catch {
    return null
  }
}
