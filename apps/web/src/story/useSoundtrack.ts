import { useCallback, useEffect, useState } from 'react'
import { createSoundtrack, type Energy, type Soundtrack } from '../lib/soundtrack'

const PREF_KEY = 'looped:sound'
const ENERGY: Record<string, Energy> = { cover: 1, outro: 1, roast: 3, receipt: 3 }

const readPref = () => {
  try {
    return localStorage.getItem(PREF_KEY) === 'on'
  } catch {
    return false
  }
}
const writePref = (on: boolean) => {
  try {
    localStorage.setItem(PREF_KEY, on ? 'on' : 'off')
  } catch {
    /* private mode */
  }
}

/** Sound is opt-in. A remembered "on" still waits for a tap, because browsers block audio until one. */
export function useSoundtrack(cardId: string, paused: boolean) {
  const [on, setOn] = useState(readPref)
  const [track, setTrack] = useState<Soundtrack | null>(null)

  useEffect(() => {
    if (!on || track) return
    const start = () => setTrack(createSoundtrack())
    window.addEventListener('pointerdown', start, { once: true })
    window.addEventListener('keydown', start, { once: true })
    return () => {
      window.removeEventListener('pointerdown', start)
      window.removeEventListener('keydown', start)
    }
  }, [on, track])

  useEffect(() => () => track?.close(), [track])

  useEffect(() => {
    if (!track) return
    track.chunk()
    if (cardId === 'archetype') track.drop()
    else track.setEnergy(ENERGY[cardId] ?? 2)
  }, [track, cardId])

  useEffect(() => track?.duck(paused), [track, paused])

  const toggle = useCallback(() => {
    const next = !on
    setOn(next)
    writePref(next)
    setTrack(next ? createSoundtrack() : null)
  }, [on])

  return { on, toggle }
}
