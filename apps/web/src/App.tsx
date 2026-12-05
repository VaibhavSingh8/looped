import { useCallback, useEffect, useState } from 'react'
import type { LoopedStats } from '@looped/core'
import { Landing } from './landing/Landing'
import { Privacy } from './landing/Privacy'
import { StoryPlayer } from './story/StoryPlayer'
import { count } from './lib/count'
import { shareUrl, statsFromHash } from './lib/share'

type View = { kind: 'landing' } | { kind: 'privacy' } | { kind: 'story'; stats: LoopedStats; owner: boolean; key: number; start?: string }

const OWNER_KEY = 'looped:owner-hash'
const endBoot = () => document.documentElement.classList.remove('story-boot')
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

  const loadHash = useCallback(async () => {
    if (!location.hash.includes('d=')) return endBoot()
    const stats = await statsFromHash()
    if (!stats) return endBoot()
    // The CLI appends &me=1 when it opens your own story; we strip it so copied links don't carry it.
    const flagged = /[#&]me=1/.test(location.hash)
    const fromCli = flagged && !document.referrer
    if (flagged) history.replaceState(null, '', `/${location.hash.replace(/&me=1/, '')}`)
    const owner = fromCli || safeSession.get(OWNER_KEY) === location.hash
    if (owner) safeSession.set(OWNER_KEY, location.hash)
    if (fromCli) count('created-agent')
    else if (!owner) count('viewed')
    setView({ kind: 'story', stats, owner, key: Date.now() })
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

  const openStory = async (stats: LoopedStats, start?: string) => {
    // Keep the story in the URL fragment so refresh works. The fragment is never sent to a server.
    const url = await shareUrl(stats)
    const hash = url.slice(url.indexOf('#'))
    history.replaceState(null, '', `/${hash}`)
    safeSession.set(OWNER_KEY, hash)
    setView({ kind: 'story', stats, owner: true, key: Date.now(), start })
    window.scrollTo(0, 0)
  }

  const home = () => {
    endBoot()
    history.pushState(null, '', '/')
    setView({ kind: 'landing' })
  }

  if (view.kind === 'story') return <StoryPlayer key={view.key} stats={view.stats} owner={view.owner} start={view.start} onExit={home} />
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
