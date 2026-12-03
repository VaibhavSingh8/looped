/// <reference lib="webworker" />
import { unzip } from 'fflate'
import { Accumulator, detectExport, parseChatGPT, parseClaudeExport, type Profession } from '@looped/core'

/*
 * Runs off the main thread, entirely in the browser.
 * From a ChatGPT / Claude export zip we open ONLY conversations*.json — never the account/user files.
 */

export type WorkerIn = { file: File; profession: Profession; year: number }
export type WorkerOut =
  | { type: 'progress'; label: string }
  | { type: 'done'; stats: import('@looped/core').LoopedStats }
  | { type: 'error'; message: string }

const post = (m: WorkerOut) => (self as unknown as Worker).postMessage(m)
const CONVERSATIONS = /(^|\/)conversations[^/]*\.json$/i

function unzipConversations(buf: Uint8Array): Promise<Uint8Array[]> {
  return new Promise((resolve, reject) =>
    unzip(buf, { filter: (f) => CONVERSATIONS.test(f.name) }, (err, files) =>
      err ? reject(err) : resolve(Object.values(files)),
    ),
  )
}

self.onmessage = async (e: MessageEvent<WorkerIn>) => {
  const { file, profession, year } = e.data
  try {
    post({ type: 'progress', label: 'Opening the file (locally)…' })
    const buf = new Uint8Array(await file.arrayBuffer())
    const isZip = buf[0] === 0x50 && buf[1] === 0x4b
    const chunks = isZip ? await unzipConversations(buf) : [buf]
    if (chunks.length === 0) throw new Error("Couldn't find conversations.json in that zip. Is it a ChatGPT or Claude export?")

    const acc = new Accumulator(year)
    const decoder = new TextDecoder()
    for (const chunk of chunks) {
      post({ type: 'progress', label: 'Reading your conversations…' })
      const data = JSON.parse(decoder.decode(chunk))
      const kind = detectExport(data)
      if (kind === 'chatgpt') parseChatGPT(data, acc)
      else if (kind === 'claude') parseClaudeExport(data, acc)
    }
    if (acc.promptCount === 0) throw new Error(`No messages from ${year} found in that export.`)
    post({ type: 'progress', label: 'Counting your sins…' })
    post({ type: 'done', stats: acc.build(profession, true) })
  } catch (err) {
    post({ type: 'error', message: err instanceof Error ? err.message : 'Something went wrong reading that file.' })
  }
}
