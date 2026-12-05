import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { LoopedStats } from '@looped/core'
import { derive } from '../lib/derive'
import { buildDeck, CardFrame, type DeckCard, type Mode } from './cards'
import { ShareSheet } from './ShareSheet'
import { useSoundtrack } from './useSoundtrack'

const DURATION = 7000
const HOLD_MS = 220
/** rAF stops in background tabs; cap each tick so returning to the tab doesn't skip a card. */
const MAX_TICK_MS = 100

export function StoryPlayer({ stats, owner, start, onExit }: { stats: LoopedStats; owner: boolean; start?: string; onExit: () => void }) {
  const i = useMemo(() => derive(stats), [stats])
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set(stats.hidden))
  const deck = useMemo(() => buildDeck(i).filter((c) => !hidden.has(c.id)), [i, hidden])
  const [rawIdx, setIdx] = useState(() => Math.max(0, deck.findIndex((c) => c.id === start)))
  const idx = Math.min(rawIdx, deck.length - 1)
  const card = deck[idx]
  const [mode, setMode] = useState<Mode>('truth')
  const [held, setHeld] = useState(false)
  const [sharing, setSharing] = useState(false)
  const last = idx === deck.length - 1
  const sound = useSoundtrack(card.id, held || sharing)

  const go = useCallback((d: number) => setIdx((x) => Math.min(deck.length - 1, Math.max(0, Math.min(x, deck.length - 1) + d))), [deck.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return sharing ? setSharing(false) : onExit()
      if (sharing) return
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        go(1)
      } else if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onExit, sharing])

  const holdTimer = useRef(0)
  const startHold = () => {
    holdTimer.current = window.setTimeout(() => setHeld(true), HOLD_MS)
  }
  const cancelHold = () => {
    window.clearTimeout(holdTimer.current)
    setHeld(false)
  }
  const release = (d: number) => {
    window.clearTimeout(holdTimer.current)
    if (held) setHeld(false)
    else go(d)
  }

  const hideable = owner && card.id !== 'cover' && card.id !== 'outro'
  const sharedStats = useMemo(() => withHidden(stats, hidden), [stats, hidden])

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
        <ProgressBars count={deck.length} idx={idx} paused={held || sharing || last} onDone={() => go(1)} />
        <button className={`mute${sound.blocked ? ' waiting' : ''}`} onPointerDown={sound.press} onKeyDown={sound.press} onClick={sound.toggle} aria-label={sound.on && !sound.blocked ? 'Mute music' : 'Play music'} aria-pressed={sound.on && !sound.blocked}>
          <SpeakerIcon on={sound.on && !sound.blocked} />
        </button>
        <div key={`${card.id}-${mode}`} style={{ position: 'absolute', inset: 0 }}>
          <Slide card={card} i={i} mode={mode} n={idx + 1} />
        </div>
        {(['prev', 'next'] as const).map((side) => (
          <button
            key={side}
            className={`tap ${side}`}
            aria-label={side === 'prev' ? 'Previous' : 'Next'}
            // Pointer-only zones: the keyboard pages with the arrow keys, so they stay out of the tab order.
            tabIndex={-1}
            onPointerDown={startHold}
            onPointerUp={() => release(side === 'prev' ? -1 : 1)}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
          />
        ))}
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
        <button className="btn ghost small icon" onClick={onExit} aria-label="Close">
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
          <button className="btn ghost small" onClick={() => setHidden((h) => new Set(h).add(card.id))} title="Remove this card from your story, your images and your story link">
            Hide card
          </button>
        )}
        <button className="btn small" onClick={() => setSharing(true)}>
          Share
        </button>
      </div>
      {sharing && <ShareSheet stats={sharedStats} i={i} deck={deck} idx={idx} mode={mode} owner={owner} onClose={() => setSharing(false)} />}
    </div>
  )
}

/** Card + animations re-render only when the slide changes, never on progress ticks. */
const Slide = memo(function Slide(p: { card: DeckCard; i: ReturnType<typeof derive>; mode: Mode; n: number }) {
  return <CardFrame {...p} />
})

function ProgressBars({ count, idx, paused, onDone }: { count: number; idx: number; paused: boolean; onDone: () => void }) {
  const [progress, setProgress] = useState(0)
  const elapsed = useRef(0)
  const done = useRef(onDone)
  done.current = onDone

  useEffect(() => {
    elapsed.current = 0
    setProgress(0)
  }, [idx])

  useEffect(() => {
    if (paused) return
    let raf = 0
    let prev = performance.now()
    const tick = (now: number) => {
      elapsed.current += Math.min(now - prev, MAX_TICK_MS)
      prev = now
      const p = Math.min(1, elapsed.current / DURATION)
      setProgress(p)
      if (p >= 1) done.current()
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [paused, idx])

  const lastCard = idx === count - 1
  return (
    <div className="bars">
      {Array.from({ length: count }, (_, k) => (
        <span key={k}>
          <i style={{ width: k < idx || (lastCard && k === idx) ? '100%' : k === idx ? `${progress * 100}%` : '0%' }} />
        </span>
      ))}
    </div>
  )
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
      {on ? <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
    </svg>
  )
}

/** Hidden cards travel with the link; their free text (phrases, roast) doesn't travel at all. */
function withHidden(stats: LoopedStats, hidden: ReadonlySet<string>): LoopedStats {
  if (hidden.size === 0) return stats
  return {
    ...stats,
    hidden: [...hidden],
    phrases: hidden.has('top') ? [] : stats.phrases,
    roast: hidden.has('roast') ? undefined : stats.roast,
  }
}
