import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { LoopedStats } from '@looped/core'
import { derive } from '../lib/derive'
import { buildDeck, CardFrame, type Mode } from './cards'
import { ShareSheet } from './ShareSheet'

const DURATION = 7000

export function StoryPlayer({ stats, owner, onExit }: { stats: LoopedStats; owner: boolean; onExit: () => void }) {
  const i = useMemo(() => derive(stats), [stats])
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  const deck = useMemo(() => buildDeck(i).filter((c) => !hidden.has(c.id)), [i, hidden])
  const [idx, setIdx] = useState(0)
  const [mode, setMode] = useState<Mode>('truth')
  const [held, setHeld] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [progress, setProgress] = useState(0)
  const last = idx === deck.length - 1
  const paused = held || sharing || last

  const go = useCallback((d: number) => setIdx((x) => Math.min(deck.length - 1, Math.max(0, x + d))), [deck.length])

  // progress + auto-advance
  const elapsed = useRef(0)
  useEffect(() => {
    elapsed.current = 0
    setProgress(0)
  }, [idx])
  useEffect(() => {
    if (paused) return
    let raf = 0
    let prev = performance.now()
    const tick = (now: number) => {
      if (!document.hidden) elapsed.current += now - prev
      prev = now
      const p = Math.min(1, elapsed.current / DURATION)
      setProgress(p)
      if (p >= 1) go(1)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [paused, idx, go])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (sharing) return
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        go(1)
      } else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onExit, sharing])

  const card = deck[Math.min(idx, deck.length - 1)]
  const hideable = owner && card.id !== 'cover' && card.id !== 'outro'
  const hideCard = () => setHidden((h) => new Set(h).add(card.id))
  const holdTimer = useRef<number>(0)
  const down = () => {
    holdTimer.current = window.setTimeout(() => setHeld(true), 220)
  }
  const up = (d: number) => {
    window.clearTimeout(holdTimer.current)
    if (held) setHeld(false)
    else go(d)
  }

  return (
    <div className="player">
      {!owner && (
        <div className="viewing mono">
          {stats.handle ? `@${stats.handle}'s LOOPED` : "Someone's LOOPED"} ·{' '}
          <a href="/" onClick={(e) => (e.preventDefault(), onExit())}>
            get yours →
          </a>
        </div>
      )}
      <div className="frame" style={{ background: card.bg }}>
        <div className="bars">
          {deck.map((c, k) => (
            <span key={c.id}>
              <i style={{ width: k < idx ? '100%' : k === idx ? `${(last ? 1 : progress) * 100}%` : '0%' }} />
            </span>
          ))}
        </div>
        <div key={`${card.id}-${mode}`} style={{ position: 'absolute', inset: 0 }}>
          <CardFrame card={card} i={i} mode={mode} n={idx + 1} />
        </div>
        <button className="tap prev" aria-label="Previous" onPointerDown={down} onPointerUp={() => up(-1)} onPointerLeave={() => held && setHeld(false)} />
        <button className="tap next" aria-label="Next" onPointerDown={down} onPointerUp={() => up(1)} onPointerLeave={() => held && setHeld(false)} />
        {last && (
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: '8%', zIndex: 25, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
            <button className="btn" onClick={() => setSharing(true)}>
              {owner ? 'Share my LOOPED' : 'Share this'}
            </button>
            <button className="btn ghost small" onClick={() => setIdx(0)}>
              Replay
            </button>
          </div>
        )}
      </div>
      <div className="chrome mono">
        <button className="btn ghost small" onClick={onExit} aria-label="Close">
          ✕
        </button>
        <div className="toggle" role="group" aria-label="Translation mode">
          <button aria-pressed={mode === 'truth'} onClick={() => setMode('truth')}>
            Truth
          </button>
          <button aria-pressed={mode === 'linkedin'} onClick={() => setMode('linkedin')}>
            LinkedIn
          </button>
        </div>
        {hideable && (
          <button className="btn ghost small" onClick={hideCard} title="Remove this card from your story and your images">
            Hide card
          </button>
        )}
        <button className="btn small" onClick={() => setSharing(true)}>
          Share
        </button>
      </div>
      {sharing && <ShareSheet stats={stats} i={i} deck={deck} idx={idx} mode={mode} owner={owner} onClose={() => setSharing(false)} />}
    </div>
  )
}
