import { useCallback, useEffect, useState } from 'react'
import type { LoopedStats } from '@looped/core'
import { Landing } from './landing/Landing'
import { Privacy } from './landing/Privacy'
import { StoryPlayer } from './story/StoryPlayer'
import { shareUrl, statsFromHash } from './lib/share'

type View = { kind: 'landing' } | { kind: 'privacy' } | { kind: 'story'; stats: LoopedStats; owner: boolean }

const OWNER_KEY = 'looped:owner-hash'
const safeSession = {
  get: (k: string) => {
    try {
      return sessionStorage.getItem(k)
    } catch {
      return null
    }
  },
  set: (k: string, v: string) => {
    try {
      sessionStorage.setItem(k, v)
    } catch {
      /* private mode */
    }
  },
}

export function App() {
  const [view, setView] = useState<View>(() => (location.pathname.startsWith('/privacy') ? { kind: 'privacy' } : { kind: 'landing' }))

  // Story links: #d=… (from the CLI, a friend, or a refresh).
  const loadHash = useCallback(async () => {
    if (!location.hash.includes('d=')) return
    const stats = await statsFromHash()
    if (!stats) return
    // The CLI appends &me=1 when it opens your own story; we strip it so copied links don't carry it.
    const flagged = /[#&]me=1/.test(location.hash)
    const fromCli = flagged && !document.referrer
    if (flagged) history.replaceState(null, '', `/${location.hash.replace(/&me=1/, '')}`)
    const owner = fromCli || safeSession.get(OWNER_KEY) === location.hash
    if (owner) safeSession.set(OWNER_KEY, location.hash)
    setView({ kind: 'story', stats, owner })
  }, [])

  useEffect(() => {
    loadHash()
    const onHash = () => loadHash()
    const onPop = () => setView(location.pathname.startsWith('/privacy') ? { kind: 'privacy' } : { kind: 'landing' })
    window.addEventListener('hashchange', onHash)
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('popstate', onPop)
    }
  }, [loadHash])

  const openStory = async (stats: LoopedStats) => {
    // Keep the story in the URL fragment so refresh works. The fragment is never sent to a server.
    const url = await shareUrl(stats)
    const hash = url.slice(url.indexOf('#'))
    history.replaceState(null, '', `/${hash}`)
    safeSession.set(OWNER_KEY, hash)
    setView({ kind: 'story', stats, owner: true })
    window.scrollTo(0, 0)
  }

  const home = () => {
    history.pushState(null, '', '/')
    setView({ kind: 'landing' })
  }

  if (view.kind === 'story') return <StoryPlayer stats={view.stats} owner={view.owner} onExit={home} />
  if (view.kind === 'privacy') return <Privacy onBack={home} />
  return (
    <Landing
      onStats={openStory}
      onPrivacy={() => {
        history.pushState(null, '', '/privacy')
        setView({ kind: 'privacy' })
        window.scrollTo(0, 0)
      }}
    />
  )
}
