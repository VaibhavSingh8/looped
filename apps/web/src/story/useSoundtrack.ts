import { useCallback, useEffect, useRef, useState } from 'react'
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
  const [blocked, setBlocked] = useState(false)

  useEffect(() => {
    if (!on) return
    const t = createSoundtrack()
    setTrack(t)
    setBlocked(t.blocked())
    t.onBlockedChange(setBlocked)
    return () => {
      t.close()
      setTrack(null)
      setBlocked(false)
    }
  }, [on])

  useEffect(() => {
    if (!track) return
    track.chunk()
    track.setSection(SECTION[cardId] ?? 'groove')
  }, [track, cardId])

  useEffect(() => track?.duck(paused), [track, paused])

  // The page-wide "first tap unlocks audio" listener fires on the same press, so by the time the
  // click lands the audio is already running. Remember what the press saw instead.
  const heldAtPress = useRef<boolean | null>(null)
  const press = useCallback(() => {
    heldAtPress.current = track?.blocked() ?? false
  }, [track])

  const toggle = useCallback(() => {
    const held = heldAtPress.current ?? track?.blocked() ?? false
    heldAtPress.current = null
    // While the browser is holding the audio, the speaker means "let it play", not "mute".
    if (track && held) return track.resume()
    setOn((was) => {
      writePref(!was)
      return !was
    })
  }, [track])

  return { on, blocked: on && blocked, press, toggle }
}
