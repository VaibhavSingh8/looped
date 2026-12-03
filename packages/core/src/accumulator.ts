import { emptyStats, type LoopedStats, type Profession, type Source } from './schema'
import { looksMachineMade, safePhrase, signals } from './text'

/** Phrases must repeat this often before they can appear on a card (privacy floor). */
const PHRASE_MIN_REPEATS = 3
const TOP_PHRASES = 5

/**
 * Every parser feeds events in here; it only ever keeps counts.
 * Raw text is inspected once and dropped — only safe, repeated short phrases are retained.
 */
export class Accumulator {
  readonly year: number
  private prompts = 0
  private words = 0
  private sessions = new Set<string>()
  private days = new Set<string>()
  private hours = Array(24).fill(0) as number[]
  private weekdays = Array(7).fill(0) as number[]
  private months = Array(12).fill(0) as number[]
  private phrases = new Map<string, number>()
  private models = new Map<string, number>()
  private tokens = 0
  private agentEdits = 0
  private toolCalls = 0
  private agentsSpawned = 0
  private please = 0
  private thanks = 0
  private sorry = 0
  private swears = 0
  private nos = 0
  private caps = 0
  private sources = new Set<Source>()

  constructor(year: number) {
    this.year = year
  }

  inYear(ts: Date | undefined): ts is Date {
    return !!ts && !Number.isNaN(ts.getTime()) && ts.getFullYear() === this.year
  }

  source(s: Source) {
    this.sources.add(s)
  }

  /** A message the human typed. Returns false if it was skipped. */
  prompt(ts: Date | undefined, text: string, sessionId: string): boolean {
    if (!this.inYear(ts) || looksMachineMade(text)) return false
    this.prompts++
    this.sessions.add(sessionId)
    const d = ts
    this.days.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`)
    this.hours[d.getHours()]++
    this.weekdays[(d.getDay() + 6) % 7]++
    this.months[d.getMonth()]++
    const s = signals(text)
    this.words += s.words
    if (s.please) this.please++
    if (s.thanks) this.thanks++
    if (s.sorry) this.sorry++
    if (s.no) this.nos++
    if (s.caps) this.caps++
    this.swears += s.swears
    const p = safePhrase(text)
    if (p) this.phrases.set(p, (this.phrases.get(p) || 0) + 1)
    return true
  }

  tokensUsed(ts: Date | undefined, n: number) {
    if (this.inYear(ts) && Number.isFinite(n) && n > 0) this.tokens += n
  }
  edit(ts: Date | undefined, n = 1) {
    if (this.inYear(ts)) this.agentEdits += n
  }
  tool(ts: Date | undefined, n = 1) {
    if (this.inYear(ts)) this.toolCalls += n
  }
  agent(ts: Date | undefined, n = 1) {
    if (this.inYear(ts)) this.agentsSpawned += n
  }
  model(ts: Date | undefined, name: string | undefined) {
    if (!this.inYear(ts) || !name) return
    const clean = prettyModel(name)
    if (clean) this.models.set(clean, (this.models.get(clean) || 0) + 1)
  }

  get promptCount() {
    return this.prompts
  }

  build(profession: Profession, measured = true): LoopedStats {
    const s = emptyStats(this.year, profession)
    const ranked = [...this.phrases.entries()].sort((a, b) => b[1] - a[1])
    s.sources = [...this.sources]
    s.measured = measured
    s.prompts = this.prompts
    s.sessions = this.sessions.size
    s.activeDays = this.days.size
    s.longestStreak = longestStreak(this.days)
    s.hours = this.hours
    s.weekdays = this.weekdays
    s.months = this.months
    s.tokens = this.tokens
    s.agentEdits = this.agentEdits
    s.toolCalls = this.toolCalls
    s.agentsSpawned = this.agentsSpawned
    s.topModel = [...this.models.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
    s.phrases = ranked
      .filter(([, c]) => c >= PHRASE_MIN_REPEATS)
      .slice(0, TOP_PHRASES)
      .map(([text, count]) => ({ text, count }))
    s.please = this.please
    s.thanks = this.thanks
    s.sorry = this.sorry
    s.swears = this.swears
    s.nos = this.nos
    s.caps = this.caps
    s.avgWords = this.prompts ? Math.round(this.words / this.prompts) : 0
    return s
  }
}

function longestStreak(days: Set<string>): number {
  const times = [...days]
    .map((k) => {
      const [y, m, d] = k.split('-').map(Number)
      return new Date(y, m, d).getTime()
    })
    .sort((a, b) => a - b)
  let best = 0
  let run = 0
  let prev = -Infinity
  for (const t of times) {
    run = Math.round((t - prev) / 86_400_000) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = t
  }
  return best
}

/** "claude-opus-4-8-20260101" → "Claude Opus 4.8"; drops anything that doesn't look like a public model name. */
export function prettyModel(raw: string): string | undefined {
  const m = raw.toLowerCase().replace(/^(anthropic\.|openai\/)/, '')
  if (m.includes('synthetic') || m === 'auto' || m.length > 40) return undefined
  const claude = m.match(/^claude-(opus|sonnet|haiku|fable|mythos)-(\d+)(?:-(\d{1,2}))?/)
  if (claude) {
    const fam = claude[1][0].toUpperCase() + claude[1].slice(1)
    return `Claude ${fam} ${claude[2]}${claude[3] ? '.' + claude[3] : ''}`
  }
  if (/^(gpt|o\d)/.test(m)) return m.replace(/^gpt/, 'GPT').replace(/-(\d{4}-\d{2}-\d{2}|\d{8})$/, '')
  if (m.startsWith('gemini')) return m.replace(/^gemini/, 'Gemini').replace(/-/g, ' ')
  return undefined
}
