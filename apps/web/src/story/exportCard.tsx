import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { domToBlob } from 'modern-screenshot'
import type { Insights } from '../lib/derive'
import { CardFrame, type DeckCard, type Mode } from './cards'
import { StillContext } from './primitives'

const WIDTH = 360 // ×3 = 1080 × 1920

/** Renders a card in its final state off-screen and rasterises it in the browser. Nothing is uploaded. */
export async function exportCard(card: DeckCard, i: Insights, mode: Mode, n: number): Promise<Blob> {
  const host = document.createElement('div')
  host.className = 'export-stage'
  host.style.width = `${WIDTH}px`
  document.body.appendChild(host)
  const root = createRoot(host)
  try {
    flushSync(() =>
      root.render(
        <StillContext.Provider value={true}>
          <CardFrame card={card} i={i} mode={mode} n={n} />
        </StillContext.Provider>,
      ),
    )
    await document.fonts.ready
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    const el = host.firstElementChild as HTMLElement
    const blob = await domToBlob(el, { scale: 1080 / WIDTH, type: 'image/png', backgroundColor: null })
    if (!blob) throw new Error('Could not render image')
    return blob
  } finally {
    root.unmount()
    host.remove()
  }
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
