import { decodePayload, encodePayload, type LoopedStats } from '@looped/core'

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

const deflate = (b: Uint8Array) => pipe(b, new CompressionStream('deflate-raw'))
const inflate = (b: Uint8Array) => pipe(b, new DecompressionStream('deflate-raw'))

export async function shareUrl(stats: LoopedStats): Promise<string> {
  return `${location.origin}/#d=${await encodePayload(stats, deflate)}`
}

/** Reads `#d=` from the current URL. The fragment never reaches any server. */
export async function statsFromHash(): Promise<LoopedStats | null> {
  const m = location.hash.match(/[#&]d=([^&]+)/)
  return m ? decodePayload(m[1], inflate) : null
}
