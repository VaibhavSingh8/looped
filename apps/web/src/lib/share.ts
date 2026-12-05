import { decodePayload, encodePayload, type LoopedStats } from '@looped/core'
import { siteOrigin } from './site'

/** Share payloads are tiny; anything bigger is a mistake or a decompression bomb. */
const MAX_PAYLOAD_CHARS = 8_000
const MAX_INFLATED_BYTES = 64_000

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, limit = Infinity): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream).getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > limit) {
      await reader.cancel()
      throw new Error('payload too large')
    }
    chunks.push(value)
  }
  const out = new Uint8Array(size)
  let at = 0
  for (const c of chunks) (out.set(c, at), (at += c.length))
  return out
}

const deflate = (b: Uint8Array) => pipe(b, new CompressionStream('deflate-raw'))
const inflate = (b: Uint8Array) => pipe(b, new DecompressionStream('deflate-raw'), MAX_INFLATED_BYTES)

export async function shareUrl(stats: LoopedStats): Promise<string> {
  return `${siteOrigin()}/#d=${await encodePayload(stats, deflate)}`
}

/** Finds a `#d=` payload anywhere in a URL or pasted text and decodes it locally. */
export async function statsFromLink(text: string): Promise<LoopedStats | null> {
  const m = text.match(/[#&]d=([A-Za-z0-9._-]+)/)
  if (!m || m[1].length > MAX_PAYLOAD_CHARS) return null
  return decodePayload(m[1], inflate)
}

/** The fragment never reaches any server. */
export const statsFromHash = () => statsFromLink(location.hash)
