import { useState } from 'react'
import type { LoopedStats } from '@looped/core'
import type { Insights } from '../lib/derive'
import { shareUrl } from '../lib/share'
import { siteOrigin } from '../lib/site'
import type { DeckCard, Mode } from './cards'

export function ShareSheet(props: { stats: LoopedStats; i: Insights; deck: DeckCard[]; idx: number; mode: Mode; owner: boolean; onClose: () => void }) {
  const { stats, i, deck, idx, mode, owner, onClose } = props
  const [busy, setBusy] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [prepared, setPrepared] = useState<File[] | null>(null)
  const home = siteOrigin()
  const text = `I got LOOPED: apparently I'm "${i.archetype.name}" and my work was ${i.humanPct}% human. Find out what your AI year says about you →`

  async function save(which: 'current' | 'archetype' | 'receipt') {
    const n = which === 'current' ? idx : deck.findIndex((c) => c.id === which)
    const card = deck[n]
    if (!card) return
    setBusy(which)
    setMsg(null)
    try {
      // Loaded on demand: the image renderer is the heaviest dependency and most visitors never need it.
      const { exportCard, downloadBlob } = await import('./exportCard')
      const blob = await exportCard(card, i, mode, n + 1)
      const file = new File([blob], `looped-${card.id}.png`, { type: 'image/png' })
      const saved = () => {
        downloadBlob(blob, file.name)
        setMsg('Saved. Post it as an image: it travels further than links do.')
      }
      if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
        // iOS drops the user-gesture during the async render and refuses to share; fall back to saving.
        await navigator.share({ files: [file], text }).catch((e: Error) => {
          if (e.name !== 'AbortError') saved()
        })
      } else saved()
    } catch {
      setMsg("Couldn't make the image. Try a screenshot!")
    } finally {
      setBusy(null)
    }
  }

  async function saveAll() {
    setBusy('all')
    setMsg(null)
    setPrepared(null)
    try {
      const { exportCard, downloadBlob, zipFiles } = await import('./exportCard')
      const files: File[] = []
      for (const [n, card] of deck.entries()) {
        setMsg(`Printing ${n + 1} of ${deck.length}…`)
        const blob = await exportCard(card, i, mode, n + 1)
        files.push(new File([blob], `looped-${String(n + 1).padStart(2, '0')}-${card.id}.png`, { type: 'image/png' }))
      }
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files })) {
        // Printing outlives the tap's permission to open the share sheet (iOS), so sharing takes a second tap.
        setPrepared(files)
        setMsg(`${files.length} cards ready.`)
      } else {
        downloadBlob(await zipFiles(files), 'looped-cards.zip')
        setMsg(`Saved all ${files.length} cards in one zip.`)
      }
    } catch {
      setMsg("Couldn't make the images. Try saving cards one at a time.")
    } finally {
      setBusy(null)
    }
  }

  async function shareAll() {
    if (!prepared) return
    try {
      await navigator.share({ files: prepared, text })
      setPrepared(null)
      setMsg('Shared. Post them as images: they travel further than links do.')
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setMsg("Your phone wouldn't share them. Save cards one at a time instead.")
    }
  }

  async function copyImage() {
    const card = deck[idx]
    setBusy('copy')
    setMsg(null)
    try {
      if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) throw new Error('unsupported')
      const png = import('./exportCard').then(({ exportCard }) => exportCard(card, i, mode, idx + 1))
      // Safari keeps the click's permission only if write() starts right away, so it gets a promise of the image.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
      setMsg('Image copied. Paste it straight into your post.')
    } catch {
      setMsg("Your browser can't copy images. Save the card instead.")
    } finally {
      setBusy(null)
    }
  }

  async function copy(value: string, done: string) {
    try {
      await navigator.clipboard.writeText(value)
      setMsg(done)
    } catch {
      setMsg("Your browser blocked copying. Long-press to copy instead: " + value)
    }
  }
  // The prefilled-text link only works on LinkedIn's website; the phone app swallows it and opens the feed.
  // Phones get LinkedIn's official share link instead, which the app opens as a new post with our link
  // attached. It can't carry text, so the caption goes on the clipboard to paste.
  const onPhone = matchMedia('(pointer: coarse)').matches
  const linkedInHref = onPhone
    ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(home)}`
    : `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(`${text} ${home}`)}`
  const shareToLinkedIn = () => {
    navigator.clipboard?.writeText(`${text} ${home}`).catch(() => {})
    setMsg(onPhone ? 'Caption copied. Paste it into your LinkedIn post.' : 'Caption copied too, in case LinkedIn drops it. Just paste.')
  }
  const copyLink = async () => copy(await shareUrl(stats), 'Story link copied. Anyone with it can see these stats. Nothing is stored on our side.')
  const copyText = () => copy(`${text} ${home}`, 'Caption copied.')

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Share">
        <button className="close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <h3>Spread the loop</h3>
        <p className="lead">Images get made right here in your browser. Post them anywhere.</p>
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10 }}>
            <button className="btn" disabled={!!busy} onClick={() => save('current')}>
              {busy === 'current' ? 'Printing…' : `Save this card (${deck[idx].label})`}
            </button>
            <button className="btn" disabled={!!busy} onClick={copyImage}>
              {busy === 'copy' ? 'Copying…' : 'Copy image'}
            </button>
          </div>
          <button className="btn dark" disabled={!!busy} onClick={() => save('archetype')}>
            {busy === 'archetype' ? 'Printing…' : 'Save my archetype card'}
          </button>
          <button className="btn dark" disabled={!!busy} onClick={() => save('receipt')}>
            {busy === 'receipt' ? 'Printing…' : 'Save my payslip'}
          </button>
          {prepared ? (
            <button className="btn" onClick={shareAll}>
              Share {prepared.length} images
            </button>
          ) : (
            <button className="btn dark" disabled={!!busy} onClick={saveAll}>
              {busy === 'all' ? 'Printing…' : `Save all ${deck.length} cards`}
            </button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
          <a className="btn ghost small" style={{ color: 'var(--toner)', borderColor: 'var(--toner)' }} target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(home)}`}>
            Post on X
          </a>
          <a className="btn ghost small" style={{ color: 'var(--toner)', borderColor: 'var(--toner)' }} target="_blank" rel="noreferrer" href={linkedInHref} onClick={shareToLinkedIn}>
            LinkedIn
          </a>
          <button className="btn ghost small" style={{ color: 'var(--toner)', borderColor: 'var(--toner)' }} onClick={copyText}>
            Copy caption
          </button>
          {owner && (
            <button className="btn ghost small" style={{ color: 'var(--toner)', borderColor: 'var(--toner)' }} onClick={copyLink}>
              Copy my story link
            </button>
          )}
        </div>
        {msg && <p className="note" style={{ opacity: 1, fontWeight: 700 }}>{msg}</p>}
        <p className="note">Tip: copy or save a card, then attach it to your post. Images travel further than links. The X and LinkedIn buttons share the homepage, not your stats.</p>
      </div>
    </div>
  )
}
