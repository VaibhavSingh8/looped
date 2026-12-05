import { emptyStats, PROFESSIONS, SOURCES, type LoopedStats, type Phrase, type Profession, type Source } from './schema'
import { safePhrase } from './text'

const MAX = 1e12

function num(v: unknown, max = MAX, min = 0): number {
  const n = typeof v === 'string' ? Number(v.replace(/[, _]/g, '')) : Number(v)
  if (!Number.isFinite(n)) return 0
  return Math.round(Math.min(max, Math.max(min, n)))
}

function optNum(v: unknown, max: number): number | undefined {
  if (v === undefined || v === null || v === '') return undefined
  return num(v, max)
}

function arr(v: unknown, len: number): number[] {
  const a = Array.isArray(v) ? v : []
  return Array.from({ length: len }, (_, i) => num(a[i], 1e9))
}

/** Maps whatever job someone types to the closest joke set. */
export function professionFor(v: unknown): Profession {
  const s = String(v ?? '').toLowerCase()
  if ((PROFESSIONS as readonly string[]).includes(s)) return s as Profession
  // Word boundaries matter: "development" contains "pm" and "recruiter" contains "ui".
  if (/product|\bpm\b|manager/.test(s)) return 'pm'
  if (/design|\bux\b|\bui\b/.test(s)) return 'designer'
  if (/engineer|develop|program|software|coder|\bdev\b/.test(s)) return 'engineer'
  return 'other'
}

function phrases(v: unknown): Phrase[] {
  if (!Array.isArray(v)) return []
  const out: Phrase[] = []
  for (const p of v) {
    const text = safePhrase(String(typeof p === 'string' ? p : p?.text ?? ''))
    if (!text || out.some((o) => o.text === text)) continue
    out.push({ text, count: Math.max(1, num(typeof p === 'object' ? p?.count : 1, 1e6)) })
  }
  return out.sort((a, b) => b.count - a.count).slice(0, 5)
}

function handle(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined
  const h = v.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 24)
  return h || undefined
}

/** Letters, digits and a little punctuation only: the job also lands in a shell command the user copies. */
export function jobLabel(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined
  // A leading "-" would let a job like "--json" double as a CLI flag.
  const j = v.replace(/[^\p{L}\p{M}\p{N} .&/_-]/gu, '').replace(/\s+/g, ' ').trim().replace(/^-+\s*/, '').slice(0, 24).trim()
  return j || undefined
}

export function safeLine(v: unknown, max = 140): string | undefined {
  if (typeof v !== 'string') return undefined
  const t = v.replace(/\s+/g, ' ').trim()
  if (!t || /https?:|www\.|\S+@\S+|\d{4,}|\b[\w-]+\s*(\.|\bdot\b)\s*[a-z]{2,}\b/i.test(t)) return undefined
  return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t
}

/** Validates anything claiming to be LoopedStats (e.g. decoded from a share link). */
export function sanitizeStats(input: unknown): LoopedStats {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const year = num(o.year, 2100, 2020) || new Date().getFullYear()
  const s = emptyStats(year, professionFor(o.profession))
  s.handle = handle(o.handle)
  s.job = jobLabel(o.job)
  s.sources = (Array.isArray(o.sources) ? o.sources : []).filter((x): x is Source =>
    (SOURCES as readonly string[]).includes(String(x)),
  )
  s.measured = o.measured === true
  s.prompts = num(o.prompts, 1e8)
  s.sessions = num(o.sessions, 1e7)
  s.activeDays = num(o.activeDays, 366)
  s.longestStreak = num(o.longestStreak, 366)
  s.hours = arr(o.hours, 24)
  s.weekdays = arr(o.weekdays, 7)
  s.months = arr(o.months, 12)
  s.tokens = num(o.tokens, 1e13)
  s.agentEdits = num(o.agentEdits, 1e8)
  s.toolCalls = num(o.toolCalls, 1e9)
  s.agentsSpawned = num(o.agentsSpawned, 1e7)
  s.topModel = handle(o.topModel)
  s.phrases = phrases(o.phrases)
  s.please = num(o.please, 1e8)
  s.thanks = num(o.thanks, 1e8)
  s.sorry = num(o.sorry, 1e8)
  s.swears = num(o.swears, 1e8)
  s.nos = num(o.nos, 1e8)
  s.caps = num(o.caps, 1e8)
  s.avgWords = num(o.avgWords, 5000)
  s.aiSharePct = optNum(o.aiSharePct, 100)
  s.diffsReadPct = optNum(o.diffsReadPct, 100)
  s.meetingsPerWeek = optNum(o.meetingsPerWeek, 80)
  s.roast = safeLine(o.roast)
  s.hidden = Array.isArray(o.hidden)
    ? o.hidden.filter((x): x is string => typeof x === 'string' && /^[a-z]{1,16}$/.test(x)).slice(0, 20)
    : undefined
  return s
}

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** A soft bump centred on `peak` so estimated stats still draw a believable heatmap. */
function bump(len: number, peak: number, total: number, width: number, wrap: boolean): number[] {
  const w = Array.from({ length: len }, (_, i) => {
    let d = Math.abs(i - peak)
    if (wrap) d = Math.min(d, len - d)
    return Math.exp(-(d * d) / (2 * width * width)) + 0.08
  })
  const sum = w.reduce((a, b) => a + b, 0)
  return w.map((x) => Math.round((x / sum) * total))
}

function indexOf(list: string[], v: unknown, fallback: number): number {
  if (typeof v === 'number') return Math.min(list.length - 1, Math.max(0, Math.round(v)))
  const i = list.indexOf(String(v ?? '').slice(0, 3).toLowerCase())
  return i >= 0 ? i : fallback
}

/** The JSON the "AI snitch" prompt asks ChatGPT / Claude to return. */
export function fromSnitch(input: unknown, year = new Date().getFullYear()): LoopedStats {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const s = emptyStats(year, professionFor(o.profession))
  s.sources = ['ai-snitch']
  s.measured = false
  s.prompts = num(o.prompts, 1e6)
  s.sessions = num(o.conversations, 1e5)
  s.activeDays = num(o.active_days, 366)
  s.longestStreak = Math.min(s.activeDays, num(o.longest_streak_days, 366))
  const peakHour = num(o.peak_hour, 23)
  s.hours = bump(24, peakHour, s.prompts, 3, true)
  s.weekdays = bump(7, indexOf(WEEKDAYS, o.peak_weekday, 2), s.prompts, 1.4, true)
  s.months = bump(12, indexOf(MONTHS, o.busiest_month, 9), s.prompts, 2.5, false)
  s.phrases = phrases(o.top_phrases)
  s.please = num(o.please_count, 1e6)
  s.thanks = num(o.thanks_count, 1e6)
  s.sorry = num(o.sorry_count, 1e6)
  s.swears = num(o.swear_count, 1e6)
  s.nos = num(o.no_count, 1e6)
  s.avgWords = num(o.avg_words_per_message, 2000)
  s.aiSharePct = optNum(o.ai_share_pct, 100)
  s.agentEdits = num(o.drafts_written_for_you, 1e6)
  s.roast = safeLine(o.roast)
  return s
}

/** Pulls the first JSON object out of whatever the user pasted (code fences, chatter, etc.). */
export function parseSnitchText(text: string, year?: number): LoopedStats | null {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    const obj = JSON.parse(text.slice(start, end + 1))
    // A full share payload pasted back in also works.
    if (obj && typeof obj === 'object' && 'v' in obj && 'hours' in obj) return sanitizeStats(obj)
    return fromSnitch(obj, year)
  } catch {
    return null
  }
}
