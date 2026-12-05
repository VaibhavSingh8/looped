/**
 * The one stats shape every way-in produces (CLI logs, export zips, AI snitch, quiz).
 * Only aggregates live here — never raw prompts, file paths or project names.
 */

export const PROFESSIONS = ['engineer', 'pm', 'designer', 'other'] as const
export type Profession = (typeof PROFESSIONS)[number]

export const SOURCES = ['claude-code', 'codex', 'cursor', 'chatgpt', 'claude', 'ai-snitch', 'quiz'] as const
export type Source = (typeof SOURCES)[number]

export interface Phrase {
  text: string
  count: number
}

export interface LoopedStats {
  v: 1
  year: number
  profession: Profession
  /** Optional display name the user typed themselves. */
  handle?: string
  /** Optional job the user typed themselves, printed on the cards. */
  job?: string
  sources: Source[]
  /** true when numbers come from logs/exports, false when estimated (AI snitch / quiz). */
  measured: boolean

  prompts: number
  sessions: number
  activeDays: number
  longestStreak: number
  /** 24 buckets of prompts by local hour. */
  hours: number[]
  /** 7 buckets, Monday = 0. */
  weekdays: number[]
  /** 12 buckets, January = 0. */
  months: number[]

  tokens: number
  agentEdits: number
  toolCalls: number
  agentsSpawned: number
  topModel?: string

  phrases: Phrase[]
  please: number
  thanks: number
  sorry: number
  swears: number
  nos: number
  caps: number
  avgWords: number

  aiSharePct?: number
  diffsReadPct?: number
  meetingsPerWeek?: number
  /** One-line roast written by the user's own AI (snitch mode). */
  roast?: string
  /** Card ids the owner hid before sharing. */
  hidden?: string[]
}

export const PROFESSION_LABEL: Record<Profession, string> = {
  engineer: 'Engineering',
  pm: 'Product',
  designer: 'Design',
  other: 'Miscellaneous',
}

export const SOURCE_LABEL: Record<Source, string> = {
  'claude-code': 'Claude Code',
  codex: 'Codex',
  cursor: 'Cursor',
  chatgpt: 'ChatGPT',
  claude: 'Claude',
  'ai-snitch': 'AI snitch',
  quiz: 'Quiz',
}

export function emptyStats(year: number, profession: Profession = 'engineer'): LoopedStats {
  return {
    v: 1,
    year,
    profession,
    sources: [],
    measured: false,
    prompts: 0,
    sessions: 0,
    activeDays: 0,
    longestStreak: 0,
    hours: Array(24).fill(0),
    weekdays: Array(7).fill(0),
    months: Array(12).fill(0),
    tokens: 0,
    agentEdits: 0,
    toolCalls: 0,
    agentsSpawned: 0,
    phrases: [],
    please: 0,
    thanks: 0,
    sorry: 0,
    swears: 0,
    nos: 0,
    caps: 0,
    avgWords: 0,
  }
}
