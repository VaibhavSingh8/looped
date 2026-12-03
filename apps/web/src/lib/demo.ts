import { sanitizeStats, type LoopedStats, type Profession } from '@looped/core'

/** Fictional stats for the landing page and "see an example" — clearly labelled as a sample. */
export function demoStats(profession: Profession = 'engineer'): LoopedStats {
  const hours = [42, 31, 22, 9, 3, 1, 2, 8, 30, 88, 140, 160, 120, 150, 175, 190, 170, 140, 90, 70, 85, 110, 95, 70]
  return sanitizeStats({
    v: 1,
    year: new Date().getFullYear(),
    profession,
    handle: 'sample',
    sources: ['claude-code', 'codex'],
    measured: true,
    prompts: 4812,
    sessions: 612,
    activeDays: 231,
    longestStreak: 26,
    hours,
    weekdays: [520, 610, 640, 700, 560, 180, 140],
    months: [210, 260, 330, 380, 360, 400, 420, 430, 470, 520, 560, 470],
    tokens: 48_200_000,
    agentEdits: 4812 * 0.6,
    toolCalls: 31000,
    agentsSpawned: 14,
    topModel: 'Claude Opus 5.5',
    phrases: [
      { text: 'fix it', count: 312 },
      { text: 'no. not like that', count: 188 },
      { text: 'continue', count: 141 },
      { text: 'try again', count: 97 },
      { text: 'why', count: 64 },
    ],
    please: 290,
    thanks: 210,
    sorry: 31,
    swears: 44,
    nos: 260,
    caps: 38,
    avgWords: 19,
  })
}
