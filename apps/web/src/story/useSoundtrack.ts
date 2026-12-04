import { useCallback, useEffect, useState } from 'react'
import { createSoundtrack, type Section, type Soundtrack } from '../lib/soundtrack'

const PREF_KEY = 'looped:sound'
const SECTION: Record<string, Section> = {
  cover: 'intro',
  prompts: 'groove',
  tokens: 'groove',
  edits: 'groove',
  top: 'lift',
  style: 'lift',
  clock: 'lift',
  manners: 'lift',
  human: 'build',
  translation: 'build',
  archetype: 'drop',
  roast: 'peak',
  receipt: 'peak',
  outro: 'outro',
}

const readPref = () => {
  try {
    return localStorage.getItem(PREF_KEY) !== 'off'
  } catch {
    return true
  }
}
const writePref = (on: boolean) => {
  try {
    localStorage.setItem(PREF_KEY, on ? 'on' : 'off')
  } catch {
    /* private mode */
  }
}

/** On by default; a mute is remembered. Browsers hold the audio until the visitor's first tap. */
export function useSoundtrack(cardId: string, paused: boolean) {
  const [on, setOn] = useState(readPref)
  const [track, setTrack] = useState<Soundtrack | null>(null)

  useEffect(() => {
    if (!on) return
    const t = createSoundtrack()
    setTrack(t)
    return () => {
      t.close()
      setTrack(null)
    }
  }, [on])

  useEffect(() => {
    if (!track) return
    track.chunk()
    track.setSection(SECTION[cardId] ?? 'groove')
  }, [track, cardId])

  useEffect(() => track?.duck(paused), [track, paused])

  const toggle = useCallback(() => {
    setOn((was) => {
      writePref(!was)
      return !was
    })
  }, [])

  return { on, toggle }
}
