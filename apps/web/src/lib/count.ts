import type { LoopedStats } from '@looped/core'

type CountEvent = 'created-snitch' | 'created-agent' | 'created-export' | 'created-quiz' | 'sample' | 'viewed'

/** An anonymous +1 so we know how many stories exist. Only the event name is sent; offline it's skipped. */
export function count(event: CountEvent) {
  fetch(`/api/hit/${event}`, { method: 'POST', keepalive: true }).catch(() => {})
}

export function createdEvent(stats: LoopedStats): CountEvent {
  if (stats.sources.includes('quiz')) return 'created-quiz'
  if (stats.sources.includes('ai-snitch')) return 'created-snitch'
  if (stats.sources.some((s) => s === 'chatgpt' || s === 'claude')) return 'created-export'
  return 'created-agent'
}
