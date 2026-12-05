// The only server code in LOOPED: an anonymous story counter. A request names an event and
// nothing else; we keep daily totals per event. No stats, IPs, user agents or IDs are stored.
import { DurableObject } from 'cloudflare:workers'

const EVENTS = new Set(['created-snitch', 'created-agent', 'created-export', 'created-quiz', 'sample', 'viewed'])

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
  COUNTER: DurableObjectNamespace<Counter>
}

export class Counter extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS hits (day TEXT NOT NULL, event TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, event))')
  }

  hit(event: string) {
    const day = new Date().toISOString().slice(0, 10)
    this.ctx.storage.sql.exec('INSERT INTO hits (day, event, n) VALUES (?, ?, 1) ON CONFLICT (day, event) DO UPDATE SET n = n + 1', day, event)
  }

  stats() {
    const rows = this.ctx.storage.sql.exec<{ day: string; event: string; n: number }>('SELECT day, event, n FROM hits ORDER BY day, event').toArray()
    const totals: Record<string, number> = {}
    const days: Record<string, Record<string, number>> = {}
    for (const { day, event, n } of rows) {
      totals[event] = (totals[event] ?? 0) + n
      ;(days[day] ??= {})[event] = n
    }
    const created = Object.entries(totals).reduce((sum, [e, n]) => (e.startsWith('created-') ? sum + n : sum), 0)
    return { created, totals, days }
  }
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)
    const counter = env.COUNTER.get(env.COUNTER.idFromName('global'))
    if (pathname.startsWith('/api/hit/')) {
      const event = pathname.slice('/api/hit/'.length)
      // Browsers mark our own page's requests same-origin; this keeps casual scripts from inflating counts.
      if (request.method !== 'POST' || !EVENTS.has(event) || request.headers.get('sec-fetch-site') !== 'same-origin') return json({ ok: false }, 400)
      await counter.hit(event)
      return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
    }
    if (pathname === '/api/stats') return json(await counter.stats())
    return env.ASSETS.fetch(request)
  },
}
