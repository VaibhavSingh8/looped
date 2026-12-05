import type { LoopedStats, Profession } from '@looped/core'
import { argmax } from './format'

export type Rarity = 'Common' | 'Rare' | 'Legendary'

export interface Archetype {
  id: string
  no: number
  name: string
  blurb: string
  enemy: string
  rarity: Rarity
  /** Three "power levels", 0–99, shown on the trading card. */
  powers: { label: string; value: number; display: string }[]
}

export interface Insights {
  s: LoopedStats
  humanPct: number
  aiPct: number
  peakHour: number
  peakWeekday: number
  lateNightPct: number
  weekendPct: number
  perDay: number
  politeness: number
  hostility: number
  diffsReadPct: number
  verdict: 'SPARED' | 'UNDER REVIEW' | 'ON THE LIST'
  archetype: Archetype
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const ratio = (a: number, b: number) => (b > 0 ? a / b : 0)

/**
 * The Humanity Index™ is scientifically meaningless and we say so on the card.
 * It's deterministic so the same stats always give the same number.
 */
function aiShare(s: LoopedStats): number {
  if (s.aiSharePct !== undefined) return clamp(s.aiSharePct, 1, 99)
  let x = 42
  x += 8 * Math.log10(1 + s.tokens / 1e6)
  x += 6 * Math.log10(1 + s.agentEdits / 20)
  x += 3 * Math.log10(1 + s.agentsSpawned)
  x += 4 * Math.log10(1 + s.prompts / 100)
  x -= Math.min(10, s.avgWords / 12)
  return Math.round(clamp(x, 6, 97))
}

const NIGHT: Record<Profession, string> = {
  engineer: 'The 2AM Hotfixer',
  pm: 'The Midnight Strategist',
  designer: 'The After-Hours Artist',
  other: 'The Midnight Overthinker',
}

interface Candidate {
  id: string
  name: string
  blurb: string
  enemy: string
  score: number
}

function pickArchetype(s: LoopedStats, i: Omit<Insights, 'archetype'>): Archetype {
  const per = (n: number) => ratio(n, s.prompts)
  const c: Candidate[] = [
    {
      id: 'middleware',
      name: 'The Human Middleware',
      blurb: "Moves context between agents. Hasn't done the task itself since March.",
      enemy: 'Rate limits',
      score: 1,
    },
    {
      id: 'gambler',
      name: 'The Accept-All Gambler',
      blurb: 'Reads the summary, skips the diff, hits accept. Feels lucky. Usually is.',
      enemy: 'The rollback',
      score: per(s.agentEdits) / 0.35 + (i.diffsReadPct < 15 ? 0.6 : 0),
    },
    {
      id: 'novelist',
      name: 'The Prompt Novelist',
      blurb: 'Writes prompts with chapters. The AI needed a bookmark.',
      enemy: 'Character limits',
      score: s.avgWords / 55,
    },
    {
      id: 'night',
      name: NIGHT[s.profession],
      blurb: 'Does their best work when nobody is online to stop them.',
      enemy: 'The 9AM standup',
      score: i.lateNightPct / 0.12,
    },
    {
      id: 'diplomat',
      name: 'The Robot Diplomat',
      blurb: 'Says please, says thanks, apologises to autocomplete. Will be spared.',
      enemy: 'People who say "do it"',
      score: per(s.please + s.thanks + s.sorry) / 0.12,
    },
    {
      id: 'rage',
      name: 'The Rage Prompter',
      blurb: 'Communicates exclusively in caps lock and "no". The AI is scared of you.',
      enemy: '"You\'re absolutely right"',
      score: per(s.swears * 2 + s.caps + s.nos) / 0.1,
    },
    {
      id: 'swarm',
      name: 'The Swarm Commander',
      blurb: 'Why do one thing when twelve agents can do it at once, slightly differently?',
      enemy: 'Merge conflicts',
      score: s.agentsSpawned / 15,
    },
    {
      id: 'furnace',
      name: 'The Token Furnace',
      blurb: 'Single-handedly keeping a data centre warm this winter.',
      enemy: 'The invoice',
      score: s.tokens / 4e8,
    },
    {
      id: 'weekend',
      name: 'The Weekend Warrior',
      blurb: "Saturday isn't a day off. It's a day with fewer meetings.",
      enemy: 'Brunch invitations',
      score: i.weekendPct / 0.22,
    },
    {
      id: 'artisanal',
      name: 'The Artisanal Human',
      blurb: 'Still does things by hand. Small-batch. Organic. Slightly slower.',
      enemy: 'The productivity dashboard',
      score: (s.prompts > 0 && s.prompts < 150 ? 1.3 : 0) + (i.aiPct < 35 ? 1.4 : 0),
    },
    {
      id: 'streak',
      name: 'The Streak Machine',
      blurb: 'Has not gone a day without asking a machine something. Not one.',
      enemy: 'Airplane mode',
      score: s.longestStreak / 18,
    },
    {
      id: 'courier',
      name: 'The Context Courier',
      blurb: 'Starts a fresh chat every time. Re-explains everything. Every. Time.',
      enemy: 'Context windows',
      // Heavy ChatGPT users average 3–5 chats a day; only well beyond that is a habit worth a card.
      score: ratio(s.sessions, Math.max(1, s.activeDays)) / 5,
    },
  ]
  const ranked = c.map((x, idx) => ({ ...x, no: idx + 1 })).sort((a, b) => b.score - a.score)
  const top = ranked[0]
  const rarity: Rarity = top.score > 2.4 ? 'Legendary' : top.score > 1.5 ? 'Rare' : 'Common'
  const lvl = (x: number) => Math.round(clamp(x, 1, 99))
  const powers = [
    { label: 'AI dependence', value: lvl(i.aiPct), display: String(lvl(i.aiPct)) },
    { label: 'Manners', value: lvl(i.politeness * 400), display: String(lvl(i.politeness * 400)) },
    { label: 'Night owl', value: lvl(i.lateNightPct * 300), display: String(lvl(i.lateNightPct * 300)) },
  ]
  return { id: top.id, no: top.no, name: top.name, blurb: top.blurb, enemy: top.enemy, rarity, powers }
}

export function derive(s: LoopedStats): Insights {
  const totalH = s.hours.reduce((a, b) => a + b, 0) || 1
  const totalW = s.weekdays.reduce((a, b) => a + b, 0) || 1
  const aiPct = aiShare(s)
  const politeness = ratio(s.please + s.thanks + s.sorry, s.prompts)
  const hostility = ratio(s.swears * 2 + s.caps + s.nos, s.prompts)
  const lateNightPct = (s.hours[0] + s.hours[1] + s.hours[2] + s.hours[3] + s.hours[4]) / totalH
  const base = {
    s,
    aiPct,
    humanPct: 100 - aiPct,
    peakHour: argmax(s.hours),
    peakWeekday: argmax(s.weekdays),
    lateNightPct,
    weekendPct: (s.weekdays[5] + s.weekdays[6]) / totalW,
    perDay: Math.round(ratio(s.prompts, Math.max(1, s.activeDays))),
    politeness,
    hostility,
    diffsReadPct: s.diffsReadPct ?? Math.round(clamp(100 - aiPct * 1.05, 2, 60)),
    verdict: (politeness > hostility * 1.5 && politeness > 0.04
      ? 'SPARED'
      : hostility > politeness
        ? 'ON THE LIST'
        : 'UNDER REVIEW') as Insights['verdict'],
  }
  return { ...base, archetype: pickArchetype(s, base) }
}
